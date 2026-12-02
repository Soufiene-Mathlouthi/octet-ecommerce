import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const sign = (user) =>
  jwt.sign({ id: user._id, name: user.name }, process.env.JWT_SECRET, { expiresIn: '7d' });

export const register = async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'Champs requis manquants' });
  if (String(password).length < 6) return res.status(400).json({ message: 'Mot de passe : 6 caractères minimum' });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email déjà utilisé' });
  const user = await User.create({ name, email, password });
  res.status(201).json({ token: sign(user), user: { id: user._id, name: user.name, email: user.email } });
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email || '').toLowerCase() });
  if (!user || !(await user.comparePassword(String(password || '')))) {
    return res.status(401).json({ message: 'Identifiants invalides' });
  }
  res.json({ token: sign(user), user: { id: user._id, name: user.name, email: user.email } });
};
