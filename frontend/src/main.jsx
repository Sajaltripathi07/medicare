import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { CartProvider } from './context/CartContext.jsx';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './components/common/UI.jsx';
import './index.css';
ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter><ToastProvider><AuthProvider><CartProvider><App /></CartProvider></AuthProvider></ToastProvider></BrowserRouter>);
