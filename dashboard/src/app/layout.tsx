import React from 'react';
import './global.css';

export const metadata = {
  title: 'Boucherie Nouvelle - Dashboard Admin/Staff',
  description: 'Système de gestion des commandes et profils clients Boucherie Nouvelle Point E',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <head>
        <link rel="icon" href="/favicon.ico" />
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        <div className="layout-container">
          {/* Sidebar Navigation */}
          <aside className="sidebar">
            <div className="sidebar-logo">
              <h1 className="logo-main">BOUCHERIE</h1>
              <p className="logo-sub">Nouvelle</p>
            </div>
            
            <nav>
              <ul className="nav-links">
                <li className="nav-item">
                  <a href="/">
                    <span>📊</span> Vue d'ensemble
                  </a>
                </li>
                <li className="nav-item">
                  <a href="/orders">
                    <span>🥩</span> Commandes (Click & Collect)
                  </a>
                </li>
                <li className="nav-item">
                  <a href="/clients">
                    <span>👥</span> Clients & WhatsApp
                  </a>
                </li>
              </ul>
            </nav>
          </aside>

          {/* Main Layout Viewport */}
          <main className="main-content">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
