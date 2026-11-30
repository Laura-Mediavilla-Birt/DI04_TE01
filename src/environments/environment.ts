export const environment = {
  production: false,

  // URL del backend Express+Puppeteer (carpeta /server).
  // En emulador Android usa http://10.0.2.2:3000 en vez de localhost.
  informesApiUrl: 'http://localhost:3000',

  auth: {
    email: 'lmediavilla@ikaslea.birt.eus',
    password: 'Test1234',
  },

  firebase: {
    apiKey: 'AIzaSyCRP9yHqHaixaQ6PhW67hbtHGDBp3O5-qg',
    authDomain: 'guia-restaurantes-euskadi.firebaseapp.com',
    databaseURL: 'https://guia-restaurantes-euskadi-default-rtdb.firebaseio.com',
    projectId: 'guia-restaurantes-euskadi',
    storageBucket: 'guia-restaurantes-euskadi.firebasestorage.app',
    messagingSenderId: '917572683774',
    appId: '1:917572683774:web:ff0e5c3630e59859aae2af',
    measurementId: 'G-17TEHY0ZB1'
  }
};