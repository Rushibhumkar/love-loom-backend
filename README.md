### Love Loom

(Real time guessing game)

### Backend

1. Clone the repository.
2. Run `npm install` to install dependencies.
3. Create a `.env` file and add the following:
   ```env
    DBHOST = localhost
    DBUSER = root
    DBPASSWORD=
    DATABASE=books
    NODE_PORT=5000
    API_PREFIX=/api/v1/
    JWT_SECRET=your_jwt_secret
    JWT_REFRESH_EXPIRES_IN=30d
    JWT_EXPIRES_IN=7d
    ACCESS_LOGGING=false
    ERROR_LOGGING=false
    NODEMAILER_EMAIL=
    NODEMAILER_KEY=
    GOOGLE_SECRET= # from Google Console
   ```
4. Start the server using `npm start`.

## API Endpoints

> **HOST:** `http://localhost:5000`
> <br> **SLUG:** `/api/v1/`

- **Login**: `POST {{host}}{{slug}}/users/login`
- **Get All Categories**: `GET {{host}}{{slug}}/quiz/get-categories`
- **Get All Questions**: `GET {{host}}{{slug}}/quiz/get-questions`
- **Get Questions By Category ID**: `GET {{host}}{{slug}}/quiz/get-questions/:categoryID`

## PROD Start Command for PM2

`pm2 start npm --name "datingApp" -- run server`
