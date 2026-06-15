'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

interface ClientProfile {
  id: string;
  name: string;
  phone: string;
  email?: string;
  preferred_products: string[];
  estimated_frequency: string;
  last_contact_date: string;
  total_orders_count?: number;
}

interface WhatsAppMessage {
  id: string;
  phone: string;
  message_content: string;
  is_incoming: boolean;
  timestamp: string;
}

// Mock clients
const MOCK_CLIENTS: ClientProfile[] = [
  {
    id: 'c1',
    name: 'Moussa Sow',
    phone: '+221 77 123 45 67',
    email: 'moussa@gmail.com',
    preferred_products: ['Filet de bœuf', 'Poulet entier'],
    estimated_frequency: 'Hebdomadaire',
    last_contact_date: new Date().toISOString(),
    total_orders_count: 12
  },
  {
    id: 'c2',
    name: 'Aminata Diallo',
    phone: '+221 78 543 21 09',
    preferred_products: ['Gigot d\'agneau', 'Côte de bœuf'],
    estimated_frequency: 'Mensuel',
    last_contact_date: new Date(Date.now() - 3600000).toISOString(),
    total_orders_count: 5
  },
  {
    id: 'c3',
    name: 'Fatou Ndiaye',
    phone: '+221 70 888 99 00',
    preferred_products: ['Poulet entier'],
    estimated_frequency: 'Occasionnel',
    last_contact_date: new Date(Date.now() - 172800000).toISOString(),
    total_orders_count: 2
  }
];

const MOCK_MESSAGES: WhatsAppMessage[] = [
  { id: 'm1', phone: '+221 77 123 45 67', message_content: 'Bonjour, je voudrais commander 2kg de filet pour demain 10h.', is_incoming: true, timestamp: new Date(Date.now() - 7200000).toISOString() },
  { id: 'm2', phone: '+221 77 123 45 67', message_content: 'C\'est noté, votre commande est enregistrée.', is_incoming: false, timestamp: new Date(Date.now() - 7100000).toISOString() },
  { id: 'm3', phone: '+221 78 543 21 09', message_content: 'Y a-t-il du gigot d\'agneau de disponible ce matin?', is_incoming: true, timestamp: new Date(Date.now() - 3600000).toISOString() }
];

export default function ClientsPage() {
  const [clients, setClients] = useState<ClientProfile[]>(MOCK_CLIENTS);
  const [messages, setMessages] = useState<WhatsAppMessage[]>(MOCK_MESSAGES);
  const [selectedClient, setSelectedClient] = useState<ClientProfile | null>(MOCK_CLIENTS[0]);
  const [loading, setLoading] = useState(false);

  // Sync with Supabase if active
  async function loadData() {
    try {
      if (!supabase) return;
      setLoading(true);

      // Fetch profiles
      const { data: profiles } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'CLIENT');

      // Fetch message history
      const { data: rawMsgs } = await supabase
        .from('whatsapp_messages')
        .select('*')
        .order('timestamp', { ascending: true });

      // Fetch orders counts
      const { data: orders } = await supabase
        .from('orders')
        .select('customer_phone');

      if (profiles) {
        const clientsWithCounts = profiles.map((p: any) => {
          const count = orders?.filter(o => o.customer_phone === p.phone).length || 0;
          return {
            ...p,
            total_orders_count: count
          };
        });

        setClients(clientsWithCounts);
        if (clientsWithCounts.length > 0) {
          setSelectedClient(clientsWithCounts[0]);
        }
      }

      if (rawMsgs) {
        setMessages(rawMsgs);
      }
    } catch (err) {
      console.log('Error pulling database client profiles, displaying static logs.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const selectedClientMessages = messages.filter(
    m => m.phone === selectedClient?.phone
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Fiches Clients & WhatsApp</h2>
          <p className="page-subtitle">Visualisez les préférences d'achat de vos clients, alliant l'application et WhatsApp.</p>
        </div>
        <div>
          <button className="btn btn-outline" onClick={loadData}>🔄 Recharger</button>
        </div>
      </div>

      <div className="grid-2col">
        {/* Left Column: Client list */}
        <div className="data-panel">
          <h4 className="panel-title">Clients unifiés (Identifiés par téléphone)</h4>
          <table className="custom-table" style={{ cursor: 'pointer' }}>
            <thead>
              <tr>
                <th>Client</th>
                <th>Fréquence d'achat</th>
                <th>Produits Préférés</th>
                <th>Total Commandes</th>
              </tr>
            </thead>
            <tbody>
              {clients.map(client => (
                <tr 
                  key={client.id} 
                  onClick={() => setSelectedClient(client)}
                  style={{
                    backgroundColor: selectedClient?.phone === client.phone ? '#FFF5F5' : 'transparent',
                    borderLeft: selectedClient?.phone === client.phone ? '4px solid var(--primary)' : 'none'
                  }}
                >
                  <td>
                    <div className="text-bold" style={{ color: 'var(--dark)' }}>{client.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{client.phone}</div>
                  </td>
                  <td>
                    <span className={`badge badge-${client.estimated_frequency === 'Hebdomadaire' ? 'delivered' : client.estimated_frequency === 'Mensuel' ? 'received' : 'draft'}`}>
                      {client.estimated_frequency}
                    </span>
                  </td>
                  <td>
                    {client.preferred_products.length > 0 ? (
                      <div style={{ fontSize: '13px' }}>
                        {client.preferred_products.slice(0, 2).map((p, i) => (
                          <span key={i} style={{ marginRight: '6px', padding: '2px 6px', backgroundColor: 'var(--bg-gray)', borderRadius: '4px', fontSize: '11px' }}>
                            {p}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Non calculé</span>
                    )}
                  </td>
                  <td className="text-bold" style={{ paddingLeft: '24px' }}>
                    {client.total_orders_count || 0}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Right Column: WhatsApp Live Message History */}
        <div className="data-panel" style={{ display: 'flex', flexDirection: 'column', height: '600px' }}>
          <h4 className="panel-title">Historique WhatsApp - {selectedClient ? selectedClient.name : 'Sélectionnez un client'}</h4>
          
          {selectedClient ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              
              {/* Message scroll container */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '10px', backgroundColor: 'var(--bg-gray)', borderRadius: '8px', marginBottom: '16px' }}>
                {selectedClientMessages.length === 0 ? (
                  <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
                    Aucun message WhatsApp enregistré pour ce numéro.
                  </div>
                ) : (
                  selectedClientMessages.map(msg => (
                    <div 
                      key={msg.id} 
                      style={{
                        display: 'flex',
                        justifyContent: msg.is_incoming ? 'flex-start' : 'flex-end',
                        marginBottom: '12px'
                      }}
                    >
                      <View 
                        style={{
                          maxWidth: '75%',
                          backgroundColor: msg.is_incoming ? '#FFFFFF' : 'var(--primary)',
                          color: msg.is_incoming ? 'var(--dark)' : '#FFFFFF',
                          padding: '12px',
                          borderRadius: '12px',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                        }}
                      >
                        <p style={{ fontSize: '14px', whiteSpace: 'pre-wrap', color: msg.is_incoming ? 'var(--dark)' : '#FFFFFF' }}>
                          {msg.message_content}
                        </p>
                        <span style={{ fontSize: '10px', color: msg.is_incoming ? 'var(--text-muted)' : '#ECC3C3', display: 'block', textAlign: 'right', marginTop: '4px' }}>
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </View>
                    </div>
                  ))
                )}
              </div>

              {/* Info Recap */}
              <div style={{ borderTop: '1px solid var(--card-border)', paddingTop: '15px' }}>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}>
                  <strong>Dernier contact :</strong> {selectedClient.last_contact_date ? new Date(selectedClient.last_contact_date).toLocaleString() : 'Jamais'}
                </p>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <a 
                    href={`https://wa.me/${selectedClient.phone.replace(/[^\d]/g, '')}`} 
                    target="_blank" 
                    rel="noreferrer" 
                    className="btn btn-success" 
                    style={{ flex: 1, textAlign: 'center', textDecoration: 'none' }}
                  >
                    💬 Ouvrir WhatsApp Web
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
              Sélectionnez un client dans la liste pour voir l'historique des discussions.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
