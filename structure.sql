CREATE TABLE
    `db_users` (
        `id` INT (11) NOT NULL AUTO_INCREMENT,
        `userID` VARCHAR(100) NOT NULL,
        `userFirstName` VARCHAR(100) NOT NULL,
        `userSurname` VARCHAR(100) NOT NULL,
        `userEmail` VARCHAR(50) NOT NULL,
        `userPassword` VARCHAR(255) NOT NULL,
        `userPhone` VARCHAR(15) DEFAULT NULL,
        `userAddressLine1` VARCHAR(255) DEFAULT NULL,
        `userAddressLine2` VARCHAR(255) DEFAULT NULL,
        `userAddressPostcode` VARCHAR(255) DEFAULT NULL,
        `userGender` VARCHAR(255) DEFAULT NULL,
        `userDateOfBirth` DATE DEFAULT NULL,
        `userRole` tinyint (11) NOT NULL DEFAULT 1,
        `userDateJoined` TIMESTAMP DEFAULT CURRENT_TIMESTAMP(),
        `userDateUpdated` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP() ON UPDATE CURRENT_TIMESTAMP(),
        `userLastLoggedIn` DATE DEFAULT NULL,
        `userAccountApproved` tinyint (4) DEFAULT 1,
        `userDeleted` tinyint (4) DEFAULT NULL,
        `userDeletedDate` datetime DEFAULT NULL,
        `totalFollowers` INT DEFAULT 0,
        `followings` INT DEFAULT 0,
        `posts` INT DEFAULT 0,
        `userBio` TEXT DEFAULT NULL,
        `profilePic` VARCHAR(255) DEFAULT NULL,
        `fcmToken` VARCHAR(255) DEFAULT NULL,
        `userMeta` longtext DEFAULT NULL,
        PRIMARY KEY (`id`),
        UNIQUE KEY `userID` (`userID`)
    );

INSERT INTO
    `db_users` (
        `id`,
        `userID`,
        `userFirstName`,
        `userSurname`,
        `userEmail`,
        `userPassword`,
        `userPhone`,
        `userAddressLine1`,
        `userAddressLine2`,
        `userAddressPostcode`,
        `userGender`,
        `userDateOfBirth`,
        `userRole`,
        `userDateJoined`,
        `userDateUpdated`,
        `userLastLoggedIn`,
        `userAccountApproved`,
        `userDeleted`,
        `userDeletedDate`,
        `userMeta`
    )
VALUES
    (
        1,
        '0ddc7770-bb8f-4308-aad5-4e483770fd07',
        'Testing',
        'Dev',
        'testing@dev.com',
        '$2b$10$AoLSic7y3KUs8mhYesWBoOCOPcXSlwDyNCHJCdagpMjETnVDU8iUW',
        '1234567890',
        'Address 1',
        'Address 2',
        'DEV004',
        '1',
        '2000-06-24',
        0,
        '2023-08-05',
        NULL,
        NULL,
        1,
        NULL,
        NULL,
        '{\"hairColour\":\"maroon\"}'
    );

CREATE TABLE
    `db_sessions` (
        `id` INT (11) NOT NULL AUTO_INCREMENT,
        `userID` VARCHAR(100) NOT NULL,
        `refreshToken` text NOT NULL,
        `accessToken` text NOT NULL,
        `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP(),
        `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP() ON UPDATE CURRENT_TIMESTAMP(),
        PRIMARY KEY (`id`)
    );

CREATE TABLE
    `db_uploads` (
        `id` INT (11) NOT NULL AUTO_INCREMENT,
        `userID` VARCHAR(100) NOT NULL,
        `filePath` VARCHAR(100) NOT NULL,
        `thumbnailPath` VARCHAR(100) DEFAULT NULL,
        PRIMARY KEY (`id`),
        KEY `user-upload-relation` (`userID`),
        CONSTRAINT `user-upload-relation` FOREIGN KEY (`userID`) REFERENCES `db_users` (`userID`) ON DELETE CASCADE
    );


CREATE TABLE
    db_otp_verification (
        `id` INT AUTO_INCREMENT PRIMARY KEY,
        `userID` VARCHAR(255) UNIQUE,
        `otp` VARCHAR(6),
        `attempt` INT,
        `dateUpdated` DATETIME,
        `coolDownTime` DATETIME,
        FOREIGN KEY (`userID`) REFERENCES `db_users` (`userID`) ON DELETE CASCADE
    );


CREATE TABLE
    `db_userpayout_details` (
        `id` INT (11) NOT NULL AUTO_INCREMENT,
        `userID` VARCHAR(100),
        `payout_userEmail` VARCHAR(50) NOT NULL,
        `payout_ifscCode` VARCHAR(20) NOT NULL,
        `payout_mobileNumber` VARCHAR(13) NOT NULL,
        `payout_payeeName` text NOT NULL,
        `payout_toAccount` VARCHAR(20) NOT NULL,
        `payout_toUpi` VARCHAR(30) NOT NULL,
        `payout_meta` longtext DEFAULT NULL,
        PRIMARY KEY (`id`),
        KEY `payout_userRelation` (`userID`),
        CONSTRAINT `payout_userRelation` FOREIGN KEY (`userID`) REFERENCES `db_users` (`userID`)
    );

CREATE TABLE
    `db_chat_messages` (
        `id` INT (11) NOT NULL AUTO_INCREMENT,
        `messageID` VARCHAR(100) NOT NULL,
        `senderID` VARCHAR(100) NOT NULL,
        `receiverID` VARCHAR(100) DEFAULT NULL,
        `chatID` VARCHAR(100) NOT NULL,
        `message` text NOT NULL,
        `messageType` enum ('text', 'image', 'video', 'file') DEFAULT 'text',
        `timestamp` datetime DEFAULT CURRENT_TIMESTAMP(),
        `isRead` tinyint (1) DEFAULT 0,
        PRIMARY KEY (`id`),
        UNIQUE KEY `messageID` (`messageID`),
        KEY `senderID` (`senderID`),
        KEY `idx_chat_messages_chatid_timestamp` (`chatID`, `timestamp`),
        KEY `idx_chatID_timestamp` (`chatID`, `timestamp`),
        CONSTRAINT `db_chat_messages_ibfk_1` FOREIGN KEY (`senderID`) REFERENCES `db_users` (`userID`)
    );

CREATE TABLE
    `db_chats` (
        `id` INT (11) NOT NULL AUTO_INCREMENT,
        `chatID` VARCHAR(100) NOT NULL,
        `chatType` enum ('private', 'broadcast', 'group') NOT NULL,
        `chatName` VARCHAR(255) DEFAULT NULL,
        `chatWith` VARCHAR(100) DEFAULT NULL,
        `createdBy` VARCHAR(100) DEFAULT NULL,
        `createdAt` datetime DEFAULT CURRENT_TIMESTAMP(),
        PRIMARY KEY (`id`),
        UNIQUE KEY `chatID` (`chatID`),
        KEY `idx_chat_createdAt` (`chatID`, `createdAt`),
        KEY `idx_chatID_createdAt` (`chatID`, `createdAt`),
        KEY `idx_createdBy_chatWith` (`createdBy`, `chatWith`)
    );

CREATE TABLE
    `db_chat_members` (
        `id` INT (11) NOT NULL AUTO_INCREMENT,
        `chatID` VARCHAR(100) DEFAULT NULL,
        `userID` VARCHAR(100) DEFAULT NULL,
        `joinedAt` datetime DEFAULT CURRENT_TIMESTAMP(),
        PRIMARY KEY (`id`),
        KEY `userID` (`userID`),
        KEY `chatID` (`chatID`),
        CONSTRAINT `db_chat_members_ibfk_1` FOREIGN KEY (`userID`) REFERENCES `db_users` (`userID`),
        CONSTRAINT `db_chat_members_ibfk_2` FOREIGN KEY (`chatID`) REFERENCES `db_chats` (`chatID`)
    );


CREATE TABLE `quiz_category` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `category_id` VARCHAR(64) NOT NULL UNIQUE,
  `category_name` VARCHAR(255) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `quiz_question` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `question_id` VARCHAR(64) NOT NULL UNIQUE,
  `question_text` TEXT NOT NULL,
  `question_category_id` VARCHAR(64) NOT NULL,
  `question_options` JSON NOT NULL,
  `db_quiz_question` TEXT(20) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_question_category`
    FOREIGN KEY (`question_category_id`)
    REFERENCES `quiz_category` (`category_id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- CREATE TABLE `quiz_answer` (
--   `id` INT AUTO_INCREMENT PRIMARY KEY,
--   `userID` INT NOT NULL,
--   `answer_sessionID` VARCHAR(64) NOT NULL,
--   `question_id` VARCHAR(64) NOT NULL,
--   `answer` JSON NOT NULL,
--   `answer_timestamp` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--   `answer_metadata` JSON DEFAULT NULL,
--   CONSTRAINT `fk_answer_user`
--     FOREIGN KEY (`userID`)
--     REFERENCES `db_users` (`userID`)
--     ON DELETE CASCADE ON UPDATE CASCADE,
--   CONSTRAINT `fk_answer_question`
--     FOREIGN KEY (`question_id`)
--     REFERENCES `quiz_question` (`question_id`)
--     ON DELETE CASCADE ON UPDATE CASCADE
-- ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `quiz_answer` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userID` VARCHAR(100) NOT NULL,
  `answer_sessionID` VARCHAR(64) NOT NULL,
  `question_id` VARCHAR(64) NOT NULL,
  `answer` JSON NOT NULL,
  `answer_timestamp` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `answer_metadata` JSON DEFAULT NULL,
  CONSTRAINT `fk_answer_user`
    FOREIGN KEY (`userID`)
    REFERENCES `db_users` (`userID`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_answer_question`
    FOREIGN KEY (`question_id`)
    REFERENCES `quiz_question` (`question_id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


CREATE INDEX `idx_category_id` ON `quiz_category`(`category_id`);
CREATE INDEX `idx_question_category` ON `quiz_question`(`question_category_id`);
CREATE INDEX `idx_answer_session` ON `quiz_answer`(`answer_sessionID`);
CREATE INDEX `idx_answer_user` ON `quiz_answer`(`userID`);
CREATE INDEX `idx_answer_question` ON `quiz_answer`(`question_id`);
