const express = require('express')
const router = express.Router()
const {register,login,getUsers} = require('../controllers/authController')
const auth = require('../middleware/auth')
const adminMiddleware = require('../middleware/adminMiddleware')

// POST
router.post('/register',register)
router.post('/login',login)
router.get('/users', auth, adminMiddleware, getUsers)

module.exports = router 