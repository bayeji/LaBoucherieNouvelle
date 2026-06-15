'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

interface OrderItem {
  id: string;
  quantity: number;
  unit: string;
  price_at_order: number;
  products: {
    name: string;
  };
}

interface Order {
  id: string;
  customer_name: string;
  customer_phone: string;
  pickup_slot: string;
  payment_method: string;
  payment_status: string;
  status: string;
  total_amount: number;
  imported_from: 'app' | 'whatsapp';
  created_at: string;
  order_items: OrderItem[];
}

// Mock Initial Orders
const MOCK_ORDERS: Order[] = [
  {
    id: 'ORD-001',
    customer_name: 'Moussa Sow',
    customer_phone: '+221 77 123 45 67',
    pickup_slot: 'Demain matin (09h00 - 12h00)',
    payment_method: 'WAVE',
    payment_status: 'PAID',
    status: 'RECEIVED',
    total_amount: 17000,
    imported_from: 'app',
    created_at: new Date().toISOString(),
    order_items: [
      { id: 'item1', quantity: 2, unit: 'KG', price_at_order: 8500, products: { name: 'Filet de bœuf' } }
    ]
  },
  {
    id: 'ORD-002',
    customer_name: 'Aminata Diallo',
    customer_phone: '+221 78 543 21 09',
    pickup_slot: 'Ce soir (17h00 - 20h00)',
    payment_method: 'CASH',
    payment_status: 'PENDING',
    status: 'DRAFT', // WhatsApp parsed order intent
    total_amount: 13000,
    imported_from: 'whatsapp',
    created_at: new Date().toISOString(),
    order_items: [
      { id: 'item2', quantity: 1, unit: 'KG', price_at_order: 9500, products: { name: 'Gigot d\'agneau' } },
      { id: 'item3', quantity: 1, unit: 'UNIT', price_at_order: 3500, products: { name: 'Poulet entier' } }
    ]
  },
  {
    id: 'ORD-003',
    customer_name: 'Khadim Gueye',
    customer_phone: '+221 76 987 65 43',
    pickup_slot: 'Samedi après-midi',
    payment_method: 'CASH',
    payment_status: 'PAID',
    status: 'DELIVERED',
    total_amount: 7500,
    imported_from: 'whatsapp',
    created_at: new Date(Date.now() - 86400000).toISOString(),
    order_items: [
      { id: 'item4', quantity: 1, unit: 'KG', price_at_order: 7500, products: { name: 'Côte de bœuf' } }
    ]
  }
];

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>(MOCK_ORDERS);
  const [activeTab, setActiveTab] = useState<'ACTIVE' | 'DRAFTS' | 'COMPLETED'>('ACTIVE');

  // Load orders from Supabase if connected
  async function loadOrders() {
    try {
      if (!supabase) return;
      const { data, error } = await supabase
        .from('orders')
        .select('*, order_items(*, products(*))')
        .order('created_at', { ascending: false });
      
      if (data) {
        setOrders(data as any[]);
      }
    } catch (err) {
      console.log('Using local state for orders display.');
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  // Update order status trigger
  const updateOrderStatus = async (orderId: string, newStatus: string, newPaymentStatus?: string) => {
    try {
      if (supabase) {
        const updatePayload: any = { status: newStatus };
        if (newPaymentStatus) {
          updatePayload.payment_status = newPaymentStatus;
        }

        const { error } = await supabase
          .from('orders')
          .update(updatePayload)
          .eq('id', orderId);

        if (error) throw error;
        loadOrders();
      } else {
        // Mock state update
        setOrders(prev => prev.map(o => {
          if (o.id === orderId) {
            return { 
              ...o, 
              status: newStatus,
              payment_status: newPaymentStatus || o.payment_status
            };
          }
          return o;
        }));
      }
    } catch (err) {
      alert('Failed to update order status');
    }
  };

  // Filter orders according to selected tab
  const getFilteredOrders = () => {
    switch (activeTab) {
      case 'DRAFTS':
        return orders.filter(o => o.status === 'DRAFT');
      case 'COMPLETED':
        return orders.filter(o => ['DELIVERED', 'CANCELLED'].includes(o.status));
      case 'ACTIVE':
      default:
        return orders.filter(o => ['RECEIVED', 'PREPARING', 'READY'].includes(o.status));
    }
  };

  const currentList = getFilteredOrders();

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Suivi des Commandes</h2>
          <p className="page-subtitle">Gérez la préparation et le retrait des commandes client Point E.</p>
        </div>
        <div>
          <button className="btn btn-outline" onClick={loadOrders}>🔄 Actualiser</button>
        </div>
      </div>

      {/* Navigation tabs */}
      <div style={{ display: 'flex', gap: '15px', marginBottom: '24px', borderBottom: '1px solid var(--card-border)', paddingBottom: '12px' }}>
        <button 
          onClick={() => setActiveTab('ACTIVE')}
          style={{
            padding: '10px 20px',
            border: 'none',
            background: 'none',
            fontSize: '15px',
            fontWeight: 'bold',
            color: activeTab === 'ACTIVE' ? 'var(--primary)' : 'var(--text-muted)',
            borderBottom: activeTab === 'ACTIVE' ? '3px solid var(--primary)' : 'none',
            cursor: 'pointer'
          }}
        >
          Preparation ({orders.filter(o => ['RECEIVED', 'PREPARING', 'READY'].includes(o.status)).length})
        </button>
        <button 
          onClick={() => setActiveTab('DRAFTS')}
          style={{
            padding: '10px 20px',
            border: 'none',
            background: 'none',
            fontSize: '15px',
            fontWeight: 'bold',
            color: activeTab === 'DRAFTS' ? 'var(--primary)' : 'var(--text-muted)',
            borderBottom: activeTab === 'DRAFTS' ? '3px solid var(--primary)' : 'none',
            cursor: 'pointer'
          }}
        >
          Drafts WhatsApp ({orders.filter(o => o.status === 'DRAFT').length})
        </button>
        <button 
          onClick={() => setActiveTab('COMPLETED')}
          style={{
            padding: '10px 20px',
            border: 'none',
            background: 'none',
            fontSize: '15px',
            fontWeight: 'bold',
            color: activeTab === 'COMPLETED' ? 'var(--primary)' : 'var(--text-muted)',
            borderBottom: activeTab === 'COMPLETED' ? '3px solid var(--primary)' : 'none',
            cursor: 'pointer'
          }}
        >
          Historique ({orders.filter(o => ['DELIVERED', 'CANCELLED'].includes(o.status)).length})
        </button>
      </div>

      {/* Orders Grid cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
        {currentList.length === 0 ? (
          <div style={{ gridColumn: '1 / -1', padding: '50px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
            Aucune commande dans cet onglet.
          </div>
        ) : (
          currentList.map(order => (
            <div key={order.id} className="data-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', border: order.status === 'DRAFT' ? '2px dashed var(--warning)' : '1px solid var(--card-border)' }}>
              <div>
                <div className="flex-between" style={{ marginBottom: '12px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 'bold' }}>{order.id}</span>
                  <span className={`badge badge-${order.status.toLowerCase()}`}>{order.status}</span>
                </div>

                <div style={{ marginBottom: '12px' }}>
                  <h4 style={{ fontSize: '16px', fontWeight: 'bold', color: 'var(--dark)' }}>{order.customer_name}</h4>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>📞 {order.customer_phone}</p>
                </div>

                <div style={{ backgroundColor: 'var(--bg-gray)', padding: '10px', borderRadius: '8px', marginBottom: '12px', fontSize: '13px' }}>
                  <p><strong>Retrait :</strong> {order.pickup_slot}</p>
                  <p><strong>Paiement :</strong> {order.payment_method} ({order.payment_status})</p>
                  <p><strong>Canal :</strong> <span className={`badge ${order.imported_from === 'whatsapp' ? 'badge-whatsapp' : 'badge-app'}`}>{order.imported_from}</span></p>
                </div>

                {/* Items */}
                <div style={{ marginBottom: '16px' }}>
                  <p style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '6px' }}>Produits :</p>
                  <ul style={{ paddingLeft: '20px', fontSize: '13px' }}>
                    {order.order_items.map((item, idx) => (
                      <li key={idx}>
                        {item.quantity} {item.unit} x {item.products?.name || 'Produit'}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Action Buttons depending on status */}
              <div style={{ borderTop: '1px solid var(--card-border)', paddingTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '15px', fontWeight: 'bold', color: 'var(--primary)' }}>
                  {order.total_amount.toLocaleString()} FCFA
                </span>
                
                <div style={{ display: 'flex', gap: '8px' }}>
                  {order.status === 'DRAFT' && (
                    <>
                      <button className="btn btn-success" onClick={() => updateOrderStatus(order.id, 'RECEIVED')}>
                        Approuver
                      </button>
                      <button className="btn btn-danger" style={{ padding: '8px' }} onClick={() => updateOrderStatus(order.id, 'CANCELLED')}>
                        Annuler
                      </button>
                    </>
                  )}
                  {order.status === 'RECEIVED' && (
                    <button className="btn btn-primary" onClick={() => updateOrderStatus(order.id, 'PREPARING')}>
                      Préparer
                    </button>
                  )}
                  {order.status === 'PREPARING' && (
                    <button className="btn btn-success" onClick={() => updateOrderStatus(order.id, 'READY')}>
                      Prête pour retrait
                    </button>
                  )}
                  {order.status === 'READY' && (
                    <button className="btn btn-success" onClick={() => updateOrderStatus(order.id, 'DELIVERED', 'PAID')}>
                      Remettre & Valider
                    </button>
                  )}
                  {['RECEIVED', 'PREPARING', 'READY'].includes(order.status) && (
                    <button className="btn btn-danger" style={{ padding: '8px 12px' }} onClick={() => updateOrderStatus(order.id, 'CANCELLED')}>
                      ✕
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
