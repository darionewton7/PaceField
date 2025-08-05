const admin = require('firebase-admin');
const { User } = require('../models');

// Inicializar Firebase Admin (configurar com suas credenciais)
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      privateKeyId: process.env.FIREBASE_PRIVATE_KEY_ID,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      clientId: process.env.FIREBASE_CLIENT_ID,
      authUri: process.env.FIREBASE_AUTH_URI,
      tokenUri: process.env.FIREBASE_TOKEN_URI,
    }),
  });
}

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: 'Token de acesso requerido' });
    }

    // Verificar token do Firebase
    const decodedToken = await admin.auth().verifyIdToken(token);
    
    // Buscar ou criar usuário no banco de dados
    let user = await User.findOne({ where: { firebase_uid: decodedToken.uid } });
    
    if (!user) {
      // Criar novo usuário se não existir
      user = await User.create({
        firebase_uid: decodedToken.uid,
        email: decodedToken.email,
        display_name: decodedToken.name || decodedToken.email.split('@')[0],
        photo_url: decodedToken.picture,
      });
    } else {
      // Atualizar última atividade
      await user.update({ last_active: new Date() });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Erro na autenticação:', error);
    return res.status(403).json({ error: 'Token inválido' });
  }
};

module.exports = { authenticateToken };

