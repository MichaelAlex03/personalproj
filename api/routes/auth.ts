import express from 'express';
import { registerUser, resendEmail, verifyEmail } from '../controller/auth/registerController.js';

export const router = express.Router();

// router.post('/login')
router.post('/register', registerUser)
router.patch('/verify', verifyEmail)
router.patch('/resend', resendEmail)
// router.post('/logout')
// router.post('/refresh')