// src/modules/socketManager.js
const { Server } = require('socket.io');
const quizUseCase = require('../controllers/quiz/quizUseCase');
const moment = require('moment');
const userUseCase = require('../controllers/users/userUseCase');

let io = null;

/**
 * In-memory room store:
 * rooms = {
 *   roomId: {
 *     host: { socketId, userID, name },
 *     guest: { socketId, userID, name } | null,
 *     category: { id, title } | null,
 *     sessionId: string,
 *     state: 'waiting'|'ready'|'in-game'|'guessing'|'finished',
 *     answers: { [userID]: [ {question_id, answer, answer_timestamp, metadata} ] },
 *     progress: { [userID]: currentQuestionNumber },
 *   }
 * }
 */
const rooms = {};

const makeRoomId = (len = 6) => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no confusing chars
  let s = '';
  for (let i = 0; i < len; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
  return s;
};

const safeEmit = (socket, event, payload) => {
  try {
    socket.emit(event, payload);
  } catch (e) {
    console.error('SafeEmit error', e);
  }
};

const initializeSocket = (server) => {
  io = new Server(server, {
    cors: { origin: '*' }
  });

  console.log('Socket.io loaded');

  io.on('connection', (socket) => {
    console.log('️‍🔥 Socket connected:', socket.id);

    // Attach quick helper to find user's room
    socket.data = socket.data || {};

    /**
     * Client events:
     * - create_room { userID, name } -> returns { success, roomId, sessionId }
     * - join_room { roomId, userID, name } -> returns success/fail
     * - leave_room
     * - spin_wheel { roomId } (host only) -> chooses random categoryId from server-provided list or client-provided list
     * - host_select_category { roomId, category } (fallback)
     * - ready_start { roomId, userID } -> toggles ready; when both ready -> emit start_game
     * - submit_answer { roomId, userID, answerObj } -> server persists answer and updates progress
     * - request_progress { roomId } -> get live progress
     * - restart_game { roomId } -> reset for new round
     */

    socket.on('create_room', async (payload, callback) => {
      try {
        const { userID, name } = payload || {};

        if (!userID) {
          return callback({ success: false, message: 'userID required' });
        }
        const roomId = makeRoomId();
        const sessionId = `sess_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
        rooms[roomId] = {
          host: { socketId: socket.id, userID, name },
          guest: null,
          category: null,
          sessionId,
          state: 'waiting',
          answers: {},
          progress: {},
          startReady: {} // to store ready flags
        };
        socket.join(roomId);
        socket.data.roomId = roomId;
        socket.data.userID = userID;
        socket.data.name = name;
        console.log(`Room ${roomId} created by ${userID}`);
        return callback({ success: true, roomId, sessionId });
      } catch (err) {
        console.error('create_room error', err);
        return callback({ success: false, message: String(err) });
      }
    });

    socket.on('join_room', async (payload, callback) => {
      try {
        const { roomId, userID, name } = payload || {};
        if (!roomId || !userID) return callback({ success: false, message: 'roomId and userID required' });
        const room = rooms[roomId];
        const _getUser = await userUseCase.getUserByUserID(userID);
        if (_getUser.length === 0) return callback({ success: false, message: 'User not found' });
        const user = _getUser[0];
        if (!room) return callback({ success: false, message: 'Room not found' });
        if (room.guest && room.guest.userID && room.host && room.host.userID && (room.guest.userID !== userID) && (room.host.userID !== userID)) {
          // room full (two distinct users)
          return callback({ success: false, message: 'Room full' });
        }

        // If user is rejoining (same userID), update their socket
        if (room.host.userID === userID) {
          room.host.socketId = socket.id;
          socket.join(roomId);
          socket.data.roomId = roomId;
          socket.data.userID = userID;
          socket.data.user = user;
          socket.data.name = name || room.host.name;
          safeEmit(socket, 'joined_room', { success: true, role: 'host', roomId, sessionId: room.sessionId, room });
          return callback({ success: true, role: 'host', roomId });
        }

        if (!room.guest || room.guest.userID === userID) {
          room.guest = { socketId: socket.id, userID, name };
          socket.join(roomId);
          socket.data.roomId = roomId;
          socket.data.userID = userID;
          socket.data.name = name;
          // init arrays
          room.answers[userID] = room.answers[userID] || [];
          room.progress[userID] = 0;
          // notify both
          console.log("\n\nuser_joined", userID, name, roomId, "\n\n");

          io.to(roomId).emit('user_joined', { userID, name, roomId, ...user });
          console.log(`User ${userID} joined room ${roomId}`);
          return callback({ success: true, role: 'guest', roomId, sessionId: room.sessionId, name: room.host.name, hostId: room.host.userID });
        }
        return callback({ success: false, message: 'Unable to join' });
      } catch (err) {
        console.error('join_room error', err);
        return callback({ success: false, message: String(err) });
      }
    });

    socket.on('leave_room', (payload) => {
      const { roomId } = payload || {};
      if (!roomId) return;
      const room = rooms[roomId];
      if (!room) return;
      // remove membership
      if (room.host && room.host.socketId === socket.id) {
        // host left -> inform guest and delete room
        if (room.guest && room.guest.socketId) {
          io.to(room.guest.socketId).emit('host_left', { message: 'Host left. Room closed.' });
        }
        delete rooms[roomId];
      } else if (room.guest && room.guest.socketId === socket.id) {
        // guest left
        if (room.host && room.host.socketId) {
          io.to(room.host.socketId).emit('guest_left', { message: 'Guest left the room.' });
        }
        room.guest = null;
      }
      socket.leave(roomId);
      delete socket.data.roomId;
    });

    socket.on('spin_wheel', (payload, callback) => {
      try {
        const { roomId } = payload || {};
        const room = rooms[roomId];
        if (!room) return callback({ success: false, message: 'Room not found' });
        // Only host may spin
        if (!room.host || socket.id !== room.host.socketId) {
          return callback({ success: false, message: 'Only host can spin' });
        }
        // categories should be provided by client in spin payload or we can ask the client to pass available categories
        // We'll expect client to send "categories" as array of {id, title}
        const categories = payload.categories || [];
        if (!Array.isArray(categories) || categories.length === 0) {
          return callback({ success: false, message: 'No categories provided to spin' });
        }
        // choose random category index (but animate client-side)
        const idx = Math.floor(Math.random() * categories.length);
        const chosen = categories[idx];
        room.category = chosen;
        room.state = 'category_selected';
        // broadcast spin result
        io.to(roomId).emit('wheel_spun', { chosenCategory: chosen, index: idx });
        return callback({ success: true, chosenCategory: chosen, index: idx });
      } catch (err) {
        console.error('spin_wheel error', err);
        return callback({ success: false, message: String(err) });
      }
    });

    socket.on('host_select_category', (payload, callback) => {
      // fallback when host manually picks category
      try {
        const { roomId, category } = payload || {};
        const room = rooms[roomId];
        if (!room) return callback({ success: false, message: 'Room not found' });
        if (!room.host || socket.id !== room.host.socketId) return callback({ success: false, message: 'Only host can select' });
        room.category = category;
        room.state = 'category_selected';
        io.to(roomId).emit('category_selected', { category });
        return callback({ success: true, category });
      } catch (err) {
        console.error('host_select_category', err);
        return callback({ success: false, message: String(err) });
      }
    });

    socket.on('ready_start', (payload, callback) => {
      try {
        const { roomId, userID } = payload || {};
        const room = rooms[roomId];
        if (!room) return callback({ success: false, message: 'Room not found' });
        room.startReady = room.startReady || {};
        room.startReady[userID] = true;
        io.to(roomId).emit('player_ready', { userID, name: (room.host.userID === userID ? room.host.name : (room.guest && room.guest.name)) });
        // check if both ready
        const hostId = room.host && room.host.userID;
        const guestId = room.guest && room.guest.userID;
        if (hostId && guestId && room.startReady[hostId] && room.startReady[guestId]) {
          // both ready -> start game
          room.state = 'in-game';
          // initialize progress & answers array
          room.answers = room.answers || {};
          room.answers[hostId] = room.answers[hostId] || [];
          room.answers[guestId] = room.answers[guestId] || [];
          room.progress = room.progress || {};
          room.progress[hostId] = 0;
          room.progress[guestId] = 0;
          io.to(roomId).emit('start_game', { message: 'Both players ready. Starting game.' });
        }
        return callback({ success: true });
      } catch (err) {
        console.error('ready_start error', err);
        return callback({ success: false, message: String(err) });
      }
    });

    socket.on('submit_answer', async (payload, callback) => {
      /**
       * payload = {
       *  roomId, userID, question_id, answer (string or array), questionIndex (1..10)
       * }
       */
      try {
        const { roomId, userID, question_id, answer, questionIndex, answer_metadata } = payload || {};
        const room = rooms[roomId];
        if (!room) return callback({ success: false, message: 'Room not found' });

        // persist answer to DB via quizUseCase.addAnswer
        const answerObj = {
          userID,
          answer_sessionID: room.sessionId,
          question_id,
          answer: JSON.stringify({ selected: Array.isArray(answer) ? answer : [answer] }),
          answer_timestamp: moment().format('YYYY-MM-DD HH:mm:ss'),
          answer_metadata: answer_metadata || {}
        };

        // call quizUseCase.addAnswer - note your function expects JSON in answer_metadata. adapt if needed.
        const added = await quizUseCase.addAnswer({
          userID,
          answer_sessionID: room.sessionId,
          question_id,
          answer: JSON.stringify(Array.isArray(answer) ? answer : [answer]),
          answer_timestamp: answerObj.answer_timestamp,
          answer_metadata: answer_metadata || {}
        });

        // update in-memory
        room.answers[userID] = room.answers[userID] || [];
        room.answers[userID].push({ question_id, answer, questionIndex, ts: answerObj.answer_timestamp });
        room.progress[userID] = questionIndex;

        // broadcast progress to other user
        io.to(roomId).emit('progress_update', {
          userID,
          progress: room.progress[userID],
          total: 10
        });

        // If user completed all 10 questions
        const hostId = room.host && room.host.userID;
        const guestId = room.guest && room.guest.userID;
        const userCompleted = room.progress[userID] >= 10;
        const hostCompleted = hostId ? (room.progress[hostId] >= 10) : false;
        const guestCompletedFlag = guestId ? (room.progress[guestId] >= 10) : false;

        if (userCompleted) {
          safeEmit(socket, 'you_finished', { message: 'You completed all questions. Wait for partner.' });
        }
        // if both completed -> move to guessing stage
        if (hostId && guestId && (room.progress[hostId] >= 10) && (room.progress[guestId] >= 10)) {
          room.state = 'guessing';
          // prepare partner answers to be guessed (we'll fetch from DB as well for safety)
          // fetch answers from DB for both players
          const hostAnswers = await quizUseCase.getAnswerBySessionAndUserID({ userID: hostId, answer_sessionID: room.sessionId });
          const guestAnswers = await quizUseCase.getAnswerBySessionAndUserID({ userID: guestId, answer_sessionID: room.sessionId });

          // send partner answers (for each user send the other's answers)
          io.to(roomId).emit('both_finished', {
            hostAnswers: hostAnswers.success ? hostAnswers.data : (room.answers[hostId] || []),
            guestAnswers: guestAnswers.success ? guestAnswers.data : (room.answers[guestId] || [])
          });

          // Both clients will handle building the guessing flow from these arrays
        }

        return callback({ success: true, dbResult: added });
      } catch (err) {
        console.error('submit_answer error', err);
        return callback({ success: false, message: String(err) });
      }
    });

    socket.on('submit_guess', async (payload, callback) => {
      /**
       * payload = { roomId, userID, guesses: [ { question_id, guessedAnswer } ] }
       * We'll compute score by comparing guessedAnswer with partner's actual answers present in room.answers (or DB cached arrays)
       */
      try {
        const { roomId, userID, guesses } = payload || {};
        const room = rooms[roomId];
        if (!room) return callback({ success: false, message: 'Room not found' });
        // determine partner
        const hostId = room.host && room.host.userID;
        const guestId = room.guest && room.guest.userID;
        const partnerId = userID === hostId ? guestId : hostId;
        if (!partnerId) return callback({ success: false, message: 'Partner not found' });

        const partnerAnswers = (room.answers && room.answers[partnerId]) || [];

        // build quick map question_id -> actual answer (string/array)
        const map = {};
        partnerAnswers.forEach(a => {
          let answer = a.answer;
          // If the answer is a string (e.g. "Tea", "Coffee"), treat it as an array.
          if (typeof answer === 'string') {
            answer = [answer];
          }
          map[a.question_id] = answer;
        });

        // compute score
        let score = 0;
        guesses.forEach(g => {
          const actual = map[g.question_id];
          const guessed = Array.isArray(g.guessedAnswer) ? g.guessedAnswer : [g.guessedAnswer];

          // no need to JSON.parse, since answer is already an array if stringified
          const matched = guessed.some(val => actual.includes(val));
          if (matched) score++;
        });

        // store result in room.tempResults
        room.tempResults = room.tempResults || {};
        room.tempResults[userID] = { guesses, score };

        // if both have submitted guesses, compute final and emit results
        const bothGuessed = (room.tempResults[hostId] && room.tempResults[guestId]);
        io.to(roomId).emit('guess_submitted', { userID, score });
        if (bothGuessed) {
          const hostScore = room.tempResults[hostId].score || 0;
          const guestScore = room.tempResults[guestId].score || 0;
          room.state = 'finished';

          // compute totalQuestions dynamically: unique question ids across both players' answers if possible
          const qSet = new Set();
          (room.answers[hostId] || []).forEach(a => qSet.add(a.question_id));
          (room.answers[guestId] || []).forEach(a => qSet.add(a.question_id));
          const totalQuestions = qSet.size || 10; // fallback to 10 if not available

          const resultsToSave = [
            { answer_sessionID: room.sessionId, userID: hostId, partnerUserID: guestId, totalQuestions, correctGuesses: hostScore },
            { answer_sessionID: room.sessionId, userID: guestId, partnerUserID: hostId, totalQuestions, correctGuesses: guestScore }
          ];

          // persist results (don't block final emit on DB failure, but log errors)
          try {
            await Promise.all(resultsToSave.map(r => quizUseCase.saveSessionResult(r)));
          } catch (dbErr) {
            console.error('Error saving session results:', dbErr);
          }

          // emit final result
          io.to(roomId).emit('final_result', {
            host: { userID: hostId, name: room.host && room.host.name, score: hostScore },
            guest: { userID: guestId, name: room.guest && room.guest.name, score: guestScore }
          });
        }

        return callback({ success: true, score });
      } catch (err) {
        console.error('submit_guess error', err);
        return callback({ success: false, message: String(err) });
      }
    });


    socket.on('restart_game', (payload, callback) => {
      try {
        const { roomId } = payload || {};
        const room = rooms[roomId];
        if (!room) return callback({ success: false, message: 'Room not found' });
        // reset flags but keep host+guest and session
        room.state = 'waiting';
        room.answers = {};
        room.progress = {};
        room.startReady = {};
        room.tempResults = {};
        io.to(roomId).emit('game_restarted', { message: 'Game restarted by host' });
        return callback({ success: true });
      } catch (err) {
        console.error('restart_game error', err);
        return callback({ success: false, message: String(err) });
      }
    });

    socket.on('disconnect', () => {
      console.log('️‍🔥 Socket disconnected:', socket.id);
      // try to cleanup from rooms if user was in a room
      try {
        const roomId = socket.data.roomId;
        if (!roomId) return;
        const room = rooms[roomId];
        if (!room) return;
        if (room.host && room.host.socketId === socket.id) {
          // host left
          if (room.guest && room.guest.socketId) io.to(room.guest.socketId).emit('host_left', { message: 'Host disconnected' });
          delete rooms[roomId];
        } else if (room.guest && room.guest.socketId === socket.id) {
          // guest left
          if (room.host && room.host.socketId) io.to(room.host.socketId).emit('guest_left', { message: 'Guest disconnected' });
          room.guest = null;
        }
      } catch (e) {
        console.error('disconnect cleanup err', e);
      }
    });
  });
};

// Getter function
const getIO = () => {
  if (!io) {
    throw new Error("Socket.io not initialized yet!");
  }
  return io;
};

module.exports = { initializeSocket, getIO, rooms };
