import firebase from 'firebase';       
import 'firebase/auth';
import 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyDz1Z_lW1z0vNLUApvfjYy74Lm4HEdpjcM',
  authDomain: 'app-lazer-71aef.firebaseapp.com',
  projectId: 'app-lazer-71aef',
  storageBucket: 'app-lazer-71aef.appspot.com',
  messagingSenderId: '918138991287',
  appId: '1:918138991287:web:812c377b223ebe26e51332',
  measurementId: 'G-D9J8EXDCKQ'
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const auth = firebase.auth();
const db   = firebase.firestore();

export { firebase, auth, db };
