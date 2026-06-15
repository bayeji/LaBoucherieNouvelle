'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase'; // Place-holder or direct supabase

// Mock Fallback Data for immediate demo
const MOCK_METRICS = {
  totalRevenue: 285500, // XOF
  totalOrders: 38,
  activeOrders: 5,
  totalClients: 19,
  whatsappOrdersCount: 22,
  appOrdersCount: 16
};

const MOCK_TOP_PRODUCTS = [
  { name: 'Filet de bœuf', quantity: 45.5, unit: 'KG', revenue: 386750 },
  { name: 'Gigot d\'agneau', quantity: 28.0, unit: 'KG', revenue: 266000 },
  { name: 'Poulet entier', quantity: 18, unit: 'UNIT', revenue: 63000 },
  { name: 'Côtelettes d\'agneau', quantity: 12.5, unit: 'KG', revenue: 110000 },
];

export default function OverviewPage() {
  const [metrics, setMetrics] = useState(MOCK_METRICS);
  const [topProducts, setTopProducts] = useState(MOCK_TOP_PRODUCTS);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Real Supabase Fetching Hook (Fails gracefully to Mock if credentials not set)
    async function fetchStats() {
      try {
        if (!supabase) return;
        
        // 1. Fetch total orders & active orders
        const { data: orders } = await supabase
          .from('orders')
          .select('total_amount, status, imported_from');
        
        // 2. Fetch total clients count
        const { count: clientCount } = await supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .eq('role', 'CLIENT');

        if (orders && orders.length > 0) {
          const totalRevenue = orders
            .filter(o => o.status !== 'CANCELLED')
            .reduce((sum, o) => sum + o.total_amount, 0);

          const activeOrders = orders.filter(o => ['RECEIVED', 'PREPARING', 'READY'].includes(o.status)).length;
          const whatsappOrdersCount = orders.filter(o => o.imported_from === 'whatsapp').length;
          const appOrdersCount = orders.filter(o => o.imported_from === 'app').length;

          setMetrics({
            totalRevenue,
            totalOrders: orders.length,
            activeOrders,
            totalClients: clientCount || 0,
            whatsappOrdersCount,
            appOrdersCount
          });
        }
      } catch (err) {
        console.log('Running overview with mock data fallbacks.');
      }
    }

    fetchStats();
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Tableau de Bord</h2>
          <p className="page-subtitle">Vue d'ensemble de l'activité de la Boucherie Nouvelle.</p>
        </div>
        <div>
          <span className="badge badge-ready">En direct</span>
        </div>
      </div>

      {/* Metrics Cards Grid */}
      <div className="metrics-grid">
        <div className="metric-card">
          <div>
            <span className="metric-label">Chiffre d'Affaires</span>
            <h3 className="metric-value">{metrics.totalRevenue.toLocaleString()} FCFA</h3>
          </div>
          <span className="metric-trend trend-up">↑ +12.4% cette semaine</span>
        </div>

        <div className="metric-card">
          <div>
            <span className="metric-label">Commandes Totales</span>
            <h3 className="metric-value">{metrics.totalOrders}</h3>
          </div>
          <span className="metric-trend trend-up">📈 {metrics.whatsappOrdersCount} via WhatsApp</span>
        </div>

        <div className="metric-card">
          <div>
            <span className="metric-label">Commandes Actives</span>
            <h3 className="metric-value">{metrics.activeOrders}</h3>
          </div>
          <span className="metric-trend text-success">⚠️ Retrait en boutique</span>
        </div>

        <div className="metric-card">
          <div>
            <span className="metric-label">Clients Enregistrés</span>
            <h3 className="metric-value">{metrics.totalClients}</h3>
          </div>
          <span className="metric-trend trend-up">👥 Sync. WhatsApp incluse</span>
        </div>
      </div>

      {/* Grid split for charts/tables */}
      <div className="grid-2col">
        {/* Left Column: Top Products */}
        <div className="data-panel">
          <h4 className="panel-title">Top 4 Produits Vendus (Tous canaux)</h4>
          <table className="custom-table">
            <thead>
              <tr>
                <th>Nom du produit</th>
                <th>Quantité vendue</th>
                <th>Unité</th>
                <th>Revenu généré</th>
              </tr>
            </thead>
            <tbody>
              {topProducts.map((p, idx) => (
                <tr key={idx}>
                  <td className="text-bold">{p.name}</td>
                  <td>{p.quantity}</td>
                  <td><span className="badge badge-draft">{p.unit}</span></td>
                  <td className="text-bold text-success">{p.revenue.toLocaleString()} FCFA</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Right Column: Channel breakdown */}
        <div className="data-panel">
          <h4 className="panel-title">Répartition des Canaux</h4>
          <div style={{ padding: '20px 0', textAlign: 'center' }}>
            <div style={{ marginBottom: '20px' }}>
              <div style={{ fontSize: '48px' }}>📲</div>
              <h5 style={{ fontSize: '18px', fontWeight: 'bold', margin: '8px 0' }}>
                WhatsApp : {Math.round((metrics.whatsappOrdersCount / metrics.totalOrders) * 100 || 58)}%
              </h5>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                {metrics.whatsappOrdersCount} commandes reçues
              </p>
            </div>
            
            <div style={{ borderTop: '1px solid var(--card-border)', paddingTop: '20px' }}>
              <div style={{ fontSize: '48px' }}>🛍️</div>
              <h5 style={{ fontSize: '18px', fontWeight: 'bold', margin: '8px 0' }}>
                Application mobile : {Math.round((metrics.appOrdersCount / metrics.totalOrders) * 100 || 42)}%
              </h5>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                {metrics.appOrdersCount} commandes reçues
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
