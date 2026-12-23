import express from 'express';
import { registerUser, resendEmail, verifyEmail } from '../controller/auth/registerController.js';
import { resetPassword, verifyReset } from '../controller/auth/loginController.js';

export const router = express.Router();

// router.post('/login')
router.post('/register', registerUser)
router.patch('/verify', verifyEmail)
router.patch('/resend', resendEmail)
router.patch('/reset', resetPassword)
router.patch('/verifyReset', verifyReset)
// router.post('/logout')
// router.post('/refresh')