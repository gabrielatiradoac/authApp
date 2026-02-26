/* EXPRESS SETUP */
const express = require('express');
const app = express();

const bodyParser = require('body-parser');
const session = require('express-session');

/* PASSPORT SETUP */
const passport = require('passport');
const connectEnsureLogin = require('connect-ensure-login');

/* MONGOOSE SETUP */
const mongoose = require('mongoose');

// ✅ Robust import: handles function export OR { default: fn }
const plm = require('passport-local-mongoose');
const passportLocalMongoose = typeof plm === 'function' ? plm : plm.default;

app.use(express.static(__dirname));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(
  session({
    secret: 'secret',
    resave: false,
    saveUninitialized: false,

    cookie: {
      secure: false,
      maxAge: 60000 // 60 seconds (you can change to 90000 for 90 seconds)
    }
  })
);

app.use(passport.initialize());
app.use(passport.session());

// Mongo connect
mongoose.connect('mongodb://127.0.0.1:27017/MyDatabase');

const Schema = mongoose.Schema;
const UserDetail = new Schema({
  username: String,
  password: String
});

UserDetail.plugin(passportLocalMongoose);
const UserDetails = mongoose.model('userInfo', UserDetail, 'userInfo');

/* PASSPORT LOCAL AUTH */
passport.use(UserDetails.createStrategy());
passport.serializeUser(UserDetails.serializeUser());
passport.deserializeUser(UserDetails.deserializeUser());

/* ROUTES */

// Login page
app.get('/login', (req, res) => {
  res.sendFile(__dirname + '/html/login.html');
});

// Login submit
app.post(
  '/login',
  passport.authenticate('local', {
    failureRedirect: '/login?info=Invalid%20Credentials'
  }),
  (req, res) => res.redirect('/')
);

// Protected home
app.get('/', connectEnsureLogin.ensureLoggedIn('/login'), (req, res) => {
  res.sendFile(__dirname + '/html/index.html');
});

// Protected private page
app.get('/private', connectEnsureLogin.ensureLoggedIn('/login'), (req, res) => {
  res.sendFile(__dirname + '/html/private.html');
});

// Protected JSON endpoint used by client JS
app.get('/user', connectEnsureLogin.ensureLoggedIn('/login'), (req, res) => {
  res.json({ username: req.user.username });
});

app.get('/seed-users', async (req, res) => {
  try {
    const users = [
      { username: 'paul', password: 'paul' },
      { username: 'joy',  password: 'joy'  },
      { username: 'ray',  password: 'ray'  }
    ];

    const results = [];

    for (const u of users) {
      try {
        await UserDetails.register({ username: u.username }, u.password);
        results.push(`created: ${u.username}/${u.password}`);
      } catch (err) {
        // if the user already exists, don’t crash
        results.push(`skipped: ${u.username} (already exists)`);
      }
    }

    res.send(results.join('<br>'));
  } catch (err) {
    res.status(500).send(err.message);
  }
});


// Logout
app.get('/logout', (req, res, next) => {
  req.logout(function (err) {
    if (err) return next(err);

    req.session.destroy(() => {
      res.clearCookie('connect.sid');
      res.sendFile(__dirname + '/html/logout.html');
    });
  });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log('App listening on port ' + port));

app.get('/create-test-user', async (req, res) => {
  try {
    await UserDetails.register({ username: 'gaby' }, 'Password123!');
    res.send('Created user: gaby / Password123!');
  } catch (err) {
    res.status(500).send(err.message);
  }
});