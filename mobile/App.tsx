import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Image,
  SafeAreaView,
  Alert,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';

// Define Color Palette
const COLORS = {
  primary: '#8B1A1A', // Dark red
  dark: '#2B1007',    // Brown-black
  light: '#FFFFFF',
  gray: '#F5F5F5',
  textGray: '#7F8C8D',
  success: '#27AE60',
  warning: '#F39C12',
};

// Seed Products local data
const PRODUCTS = [
  { id: '1', name: 'Filet de bœuf', category: 'Bœuf', price: 8500, unit: 'KG', image: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=300' },
  { id: '2', name: 'Côte de bœuf', category: 'Bœuf', price: 7500, unit: 'KG', image: 'https://images.unsplash.com/photo-1603048588665-791ca8aea617?w=300' },
  { id: '3', name: 'Gigot d\'agneau', category: 'Agneau', price: 9500, unit: 'KG', image: 'https://images.unsplash.com/photo-1514516345957-556ca7d90a29?w=300' },
  { id: '4', name: 'Côtelettes d\'agneau', category: 'Agneau', price: 8800, unit: 'KG', image: 'https://images.unsplash.com/photo-1602491453979-04a12e0823c8?w=300' },
  { id: '5', name: 'Poulet entier', category: 'Volaille', price: 3500, unit: 'UNIT', image: 'https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=300' },
];

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<'AUTH' | 'CATALOG' | 'CART' | 'CHECKOUT'>('AUTH');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<{ name: string; phone?: string; email?: string } | null>(null);
  
  // Auth Form State
  const [authMode, setAuthMode] = useState<'EMAIL' | 'PHONE'>('PHONE');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);

  // Catalog State
  const [selectedCategory, setSelectedCategory] = useState<string>('Tous');
  
  // Cart State
  const [cart, setCart] = useState<{ [key: string]: { product: typeof PRODUCTS[0]; qty: number } }>({});

  // Checkout Form State
  const [checkoutName, setCheckoutName] = useState('');
  const [checkoutPhone, setCheckoutPhone] = useState('');
  const [pickupSlot, setPickupSlot] = useState('Demain matin (09h00 - 12h00)');
  const [paymentMethod, setPaymentMethod] = useState<'WAVE' | 'ORANGE_MONEY' | 'CASH'>('CASH');
  const [isLoading, setIsLoading] = useState(false);

  // Redirect to WhatsApp handler
  const handleOrderViaWhatsApp = () => {
    const message = encodeURIComponent(
      "Bonjour Boucherie Nouvelle, je souhaite passer une commande : \n"
    );
    Linking.openURL(`https://wa.me/221785364883?text=${message}`).catch(() => {
      Alert.alert("Erreur", "WhatsApp n'est pas installé sur ce téléphone.");
    });
  };

  // Add/Remove from Cart
  const updateCartQty = (product: typeof PRODUCTS[0], change: number) => {
    const currentQty = cart[product.id]?.qty || 0;
    const newQty = Math.max(0, currentQty + change);
    
    const updatedCart = { ...cart };
    if (newQty === 0) {
      delete updatedCart[product.id];
    } else {
      updatedCart[product.id] = { product, qty: newQty };
    }
    setCart(updatedCart);
  };

  const cartCount = Object.values(cart).reduce((sum, item) => sum + item.qty, 0);
  const cartTotal = Object.values(cart).reduce((sum, item) => sum + item.product.price * item.qty, 0);

  // Authentication execution
  const handleAuth = () => {
    if (isRegistering && !name) {
      Alert.alert('Erreur', 'Veuillez saisir votre nom');
      return;
    }
    if (authMode === 'EMAIL' && !email) {
      Alert.alert('Erreur', 'Veuillez saisir votre email');
      return;
    }
    if (authMode === 'PHONE' && !phone) {
      Alert.alert('Erreur', 'Veuillez saisir votre numéro de téléphone');
      return;
    }
    if (!password) {
      Alert.alert('Erreur', 'Veuillez saisir votre mot de passe');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setIsAuthenticated(true);
      const loggedUser = {
        name: isRegistering ? name : 'Moussa Sow',
        phone: authMode === 'PHONE' ? phone : '+221 77 123 4567',
        email: authMode === 'EMAIL' ? email : 'moussa@gmail.com',
      };
      setUser(loggedUser);
      setCheckoutName(loggedUser.name);
      setCheckoutPhone(loggedUser.phone);
      setCurrentScreen('CATALOG');
      Alert.alert('Succès', `Bienvenue, ${loggedUser.name} !`);
    }, 1000);
  };

  // Skip Login / Guest Access
  const handleGuestAccess = () => {
    setIsAuthenticated(false);
    setUser(null);
    setCurrentScreen('CATALOG');
  };

  // Submit checkout
  const handlePlaceOrder = () => {
    if (!checkoutName || !checkoutPhone) {
      Alert.alert('Erreur', 'Veuillez renseigner votre nom et votre numéro de téléphone pour le retrait.');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      const orderSummary = Object.values(cart)
        .map(item => `- ${item.qty} ${item.product.unit} de ${item.product.name}`)
        .join('\n');

      if (paymentMethod === 'WAVE' || paymentMethod === 'ORANGE_MONEY') {
        Alert.alert(
          'Redirection Paiement',
          `Votre commande de ${cartTotal} FCFA est prête. Nous vous redirigeons vers votre application ${paymentMethod}...`,
          [
            {
              text: 'OK',
              onPress: () => {
                setCart({});
                setCurrentScreen('CATALOG');
              },
            },
          ]
        );
      } else {
        Alert.alert(
          'Commande Confirmée ! 🎉',
          `Merci pour votre commande !\n\nRécapitulatif :\n${orderSummary}\n\nTotal : ${cartTotal} FCFA\nRetrait : ${pickupSlot}\nPaiement : Espèces à la caisse.`,
          [
            {
              text: 'Super',
              onPress: () => {
                setCart({});
                setCurrentScreen('CATALOG');
              },
            },
          ]
        );
      }
    }, 1500);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      
      {/* Premium Header */}
      <View style={styles.header}>
        <Text style={styles.headerLogoTitle}>BOUCHERIE</Text>
        <Text style={styles.headerLogoSubtitle}>Nouvelle</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* VIEW 1: AUTHENTICATION */}
        {currentScreen === 'AUTH' && (
          <View style={styles.authContainer}>
            <Text style={styles.screenTitle}>Connexion / Inscription</Text>
            <Text style={styles.screenSubtitle}>Passez votre commande en moins de 2 minutes.</Text>

            <View style={styles.tabsContainer}>
              <TouchableOpacity
                style={[styles.tabButton, authMode === 'PHONE' && styles.activeTabButton]}
                onPress={() => setAuthMode('PHONE')}
              >
                <Text style={[styles.tabText, authMode === 'PHONE' && styles.activeTabText]}>Téléphone</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabButton, authMode === 'EMAIL' && styles.activeTabButton]}
                onPress={() => setAuthMode('EMAIL')}
              >
                <Text style={[styles.tabText, authMode === 'EMAIL' && styles.activeTabText]}>E-mail</Text>
              </TouchableOpacity>
            </View>

            {isRegistering && (
              <TextInput
                style={styles.input}
                placeholder="Nom complet"
                value={name}
                onChangeText={setName}
                placeholderTextColor={COLORS.textGray}
              />
            )}

            {authMode === 'PHONE' ? (
              <TextInput
                style={styles.input}
                placeholder="Numéro de téléphone (+221 ...)"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
                placeholderTextColor={COLORS.textGray}
              />
            ) : (
              <TextInput
                style={styles.input}
                placeholder="Adresse e-mail"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
                placeholderTextColor={COLORS.textGray}
              />
            )}

            <TextInput
              style={styles.input}
              placeholder="Mot de passe"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              placeholderTextColor={COLORS.textGray}
            />

            {isLoading ? (
              <ActivityIndicator size="large" color={COLORS.primary} style={{ marginVertical: 20 }} />
            ) : (
              <TouchableOpacity style={styles.btnPrimary} onPress={handleAuth}>
                <Text style={styles.btnText}>{isRegistering ? "S'inscrire" : "Se connecter"}</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.linkButton} onPress={() => setIsRegistering(!isRegistering)}>
              <Text style={styles.linkText}>
                {isRegistering ? "Déjà un compte ? Connectez-vous" : "Nouveau ? Créez un compte rapidement"}
              </Text>
            </TouchableOpacity>

            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OU</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Direct WhatsApp Ordering Button */}
            <TouchableOpacity style={styles.btnWhatsApp} onPress={handleOrderViaWhatsApp}>
              <Text style={styles.btnText}>📲 Commander directement via WhatsApp</Text>
            </TouchableOpacity>

            {/* Guest Access Link */}
            <TouchableOpacity style={styles.btnOutline} onPress={handleGuestAccess}>
              <Text style={styles.btnOutlineText}>Continuer sans compte (Mode Invité)</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* VIEW 2: PRODUCT CATALOG */}
        {currentScreen === 'CATALOG' && (
          <View style={styles.container}>
            <View style={styles.catalogTopBar}>
              <Text style={styles.screenTitle}>Le Catalogue</Text>
              {isAuthenticated && user && (
                <Text style={styles.welcomeText}>Bonjour, {user.name} 👋</Text>
              )}
            </View>

            {/* Categories horizontal scroll */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoriesBar}>
              {['Tous', 'Bœuf', 'Agneau', 'Volaille'].map(cat => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.categoryBadge, selectedCategory === cat && styles.categoryBadgeActive]}
                  onPress={() => setSelectedCategory(cat)}
                >
                  <Text style={[styles.categoryBadgeText, selectedCategory === cat && styles.categoryBadgeTextActive]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Catalog Grid */}
            <View style={styles.productsGrid}>
              {PRODUCTS.filter(p => selectedCategory === 'Tous' || p.category === selectedCategory).map(product => {
                const cartItem = cart[product.id];
                return (
                  <View key={product.id} style={styles.productCard}>
                    <Image source={{ uri: product.image }} style={styles.productImage} />
                    <View style={styles.productInfo}>
                      <Text style={styles.productName}>{product.name}</Text>
                      <Text style={styles.productCategory}>{product.category}</Text>
                      <Text style={styles.productPrice}>{product.price} FCFA / {product.unit}</Text>
                      
                      {/* Quantity Controls */}
                      {cartItem ? (
                        <View style={styles.qtyContainer}>
                          <TouchableOpacity
                            style={styles.qtyBtn}
                            onPress={() => updateCartQty(product, -0.5)}
                          >
                            <Text style={styles.qtyBtnText}>-</Text>
                          </TouchableOpacity>
                          <Text style={styles.qtyValue}>{cartItem.qty} {product.unit}</Text>
                          <TouchableOpacity
                            style={styles.qtyBtn}
                            onPress={() => updateCartQty(product, 0.5)}
                          >
                            <Text style={styles.qtyBtnText}>+</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <TouchableOpacity
                          style={styles.btnCardAdd}
                          onPress={() => updateCartQty(product, 1)}
                        >
                          <Text style={styles.btnCardAddText}>Ajouter</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* VIEW 3: CART PREVIEW */}
        {currentScreen === 'CART' && (
          <View style={styles.container}>
            <Text style={styles.screenTitle}>Votre Panier</Text>
            {Object.keys(cart).length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>Votre panier est actuellement vide.</Text>
                <TouchableOpacity style={styles.btnPrimary} onPress={() => setCurrentScreen('CATALOG')}>
                  <Text style={styles.btnText}>Retourner au catalogue</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View>
                {Object.values(cart).map(item => (
                  <View key={item.product.id} style={styles.cartRow}>
                    <View style={styles.cartRowDetails}>
                      <Text style={styles.cartRowName}>{item.product.name}</Text>
                      <Text style={styles.cartRowSub}>{item.product.price} FCFA / {item.product.unit}</Text>
                    </View>
                    <View style={styles.cartRowActions}>
                      <TouchableOpacity
                        style={styles.qtyBtn}
                        onPress={() => updateCartQty(item.product, -0.5)}
                      >
                        <Text style={styles.qtyBtnText}>-</Text>
                      </TouchableOpacity>
                      <Text style={styles.cartRowQtyText}>{item.qty} {item.product.unit}</Text>
                      <TouchableOpacity
                        style={styles.qtyBtn}
                        onPress={() => updateCartQty(item.product, 0.5)}
                      >
                        <Text style={styles.qtyBtnText}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}

                <View style={styles.totalBlock}>
                  <Text style={styles.totalLabel}>Total à payer :</Text>
                  <Text style={styles.totalValue}>{cartTotal} FCFA</Text>
                </View>

                <TouchableOpacity style={styles.btnPrimary} onPress={() => setCurrentScreen('CHECKOUT')}>
                  <Text style={styles.btnText}>Procéder au retrait</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* VIEW 4: GUEST OR CLIENT CHECKOUT */}
        {currentScreen === 'CHECKOUT' && (
          <View style={styles.container}>
            <Text style={styles.screenTitle}>Validation de la commande</Text>
            <Text style={styles.screenSubtitle}>Finalisez les détails du Click & Collect.</Text>

            <View style={styles.checkoutForm}>
              <Text style={styles.inputLabel}>Nom pour le retrait</Text>
              <TextInput
                style={styles.input}
                placeholder="Votre nom"
                value={checkoutName}
                onChangeText={setCheckoutName}
                placeholderTextColor={COLORS.textGray}
              />

              <Text style={styles.inputLabel}>Numéro de téléphone</Text>
              <TextInput
                style={styles.input}
                placeholder="Numéro pour vous joindre"
                keyboardType="phone-pad"
                value={checkoutPhone}
                onChangeText={setCheckoutPhone}
                placeholderTextColor={COLORS.textGray}
              />

              <Text style={styles.inputLabel}>Créneau de retrait (Point E)</Text>
              <TextInput
                style={styles.input}
                placeholder="Créneau horaire"
                value={pickupSlot}
                onChangeText={setPickupSlot}
                placeholderTextColor={COLORS.textGray}
              />

              <Text style={styles.inputLabel}>Mode de Paiement</Text>
              <View style={styles.paymentSelector}>
                <TouchableOpacity
                  style={[styles.payOption, paymentMethod === 'CASH' && styles.payOptionActive]}
                  onPress={() => setPaymentMethod('CASH')}
                >
                  <Text style={[styles.payOptionText, paymentMethod === 'CASH' && styles.payOptionTextActive]}>
                    Espèces
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.payOption, paymentMethod === 'WAVE' && styles.payOptionActive]}
                  onPress={() => setPaymentMethod('WAVE')}
                >
                  <Text style={[styles.payOptionText, paymentMethod === 'WAVE' && styles.payOptionTextActive]}>
                    Wave
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.payOption, paymentMethod === 'ORANGE_MONEY' && styles.payOptionActive]}
                  onPress={() => setPaymentMethod('ORANGE_MONEY')}
                >
                  <Text style={[styles.payOptionText, paymentMethod === 'ORANGE_MONEY' && styles.payOptionTextActive]}>
                    OM
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.priceRecap}>
                <View style={styles.recapRow}>
                  <Text style={styles.recapLabel}>Sous-total</Text>
                  <Text style={styles.recapVal}>{Math.round(cartTotal / 1.18)} FCFA</Text>
                </View>
                <View style={styles.recapRow}>
                  <Text style={styles.recapLabel}>TVA (18%)</Text>
                  <Text style={styles.recapVal}>{Math.round(cartTotal * 0.18 / 1.18)} FCFA</Text>
                </View>
                <View style={styles.recapRowBorder}>
                  <Text style={styles.recapLabelBold}>Total TTC</Text>
                  <Text style={styles.recapValBold}>{cartTotal} FCFA</Text>
                </View>
              </View>

              {isLoading ? (
                <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 20 }} />
              ) : (
                <TouchableOpacity style={styles.btnPrimary} onPress={handlePlaceOrder}>
                  <Text style={styles.btnText}>Confirmer la commande</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Global Tab Navigation */}
      <View style={styles.footerTabBar}>
        <TouchableOpacity
          style={styles.tabBarItem}
          onPress={() => {
            if (isAuthenticated) {
              setCurrentScreen('CATALOG');
            } else {
              setCurrentScreen('AUTH');
            }
          }}
        >
          <Text style={[styles.tabBarItemText, (currentScreen === 'AUTH' || currentScreen === 'CATALOG') && styles.tabBarItemTextActive]}>
            🛍️ Boutique
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabBarItem}
          onPress={() => setCurrentScreen('CART')}
        >
          <View>
            <Text style={[styles.tabBarItemText, currentScreen === 'CART' && styles.tabBarItemTextActive]}>
              🛒 Panier
            </Text>
            {cartCount > 0 && (
              <View style={styles.badgeCount}>
                <Text style={styles.badgeCountText}>{cartCount}</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>

        {!isAuthenticated && (
          <TouchableOpacity style={styles.tabBarItem} onPress={() => setCurrentScreen('AUTH')}>
            <Text style={styles.tabBarItemText}>🔑 Connexion</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },
  header: {
    paddingVertical: 15,
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderBottomWidth: 1,
    borderBottomColor: '#962020',
  },
  headerLogoTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.light,
    letterSpacing: 4,
  },
  headerLogoSubtitle: {
    fontSize: 14,
    color: '#ECC3C3',
    fontStyle: 'italic',
  },
  scrollContainer: {
    paddingBottom: 80,
    backgroundColor: COLORS.light,
  },
  container: {
    padding: 16,
  },
  authContainer: {
    padding: 24,
    marginTop: 20,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.dark,
    marginBottom: 6,
  },
  screenSubtitle: {
    fontSize: 14,
    color: COLORS.textGray,
    marginBottom: 20,
  },
  welcomeText: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '600',
  },
  catalogTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  tabsContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    borderRadius: 8,
    backgroundColor: COLORS.gray,
    padding: 4,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 6,
  },
  activeTabButton: {
    backgroundColor: COLORS.primary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.dark,
  },
  activeTabText: {
    color: COLORS.light,
  },
  input: {
    backgroundColor: COLORS.gray,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    fontSize: 15,
    color: COLORS.dark,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.dark,
    marginBottom: 6,
    marginTop: 10,
  },
  btnPrimary: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3,
  },
  btnWhatsApp: {
    backgroundColor: COLORS.success,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  btnText: {
    color: COLORS.light,
    fontSize: 16,
    fontWeight: 'bold',
  },
  btnOutline: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  btnOutlineText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: 'bold',
  },
  linkButton: {
    alignItems: 'center',
    marginVertical: 15,
  },
  linkText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  dividerText: {
    marginHorizontal: 10,
    color: COLORS.textGray,
    fontWeight: 'bold',
  },
  categoriesBar: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  categoryBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.gray,
    marginRight: 8,
  },
  categoryBadgeActive: {
    backgroundColor: COLORS.primary,
  },
  categoryBadgeText: {
    color: COLORS.dark,
    fontWeight: '600',
  },
  categoryBadgeTextActive: {
    color: COLORS.light,
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  productCard: {
    width: '48%',
    backgroundColor: COLORS.light,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  productImage: {
    width: '100%',
    height: 120,
    backgroundColor: COLORS.gray,
  },
  productInfo: {
    padding: 10,
  },
  productName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.dark,
  },
  productCategory: {
    fontSize: 11,
    color: COLORS.textGray,
    marginVertical: 2,
  },
  productPrice: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '700',
    marginBottom: 8,
  },
  qtyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.gray,
    borderRadius: 6,
    padding: 4,
  },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 4,
    backgroundColor: COLORS.light,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  qtyBtnText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.dark,
  },
  qtyValue: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.dark,
  },
  btnCardAdd: {
    backgroundColor: COLORS.primary,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  btnCardAddText: {
    color: COLORS.light,
    fontSize: 13,
    fontWeight: 'bold',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 15,
    color: COLORS.textGray,
    marginBottom: 20,
  },
  cartRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  cartRowDetails: {
    flex: 1,
  },
  cartRowName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: COLORS.dark,
  },
  cartRowSub: {
    fontSize: 12,
    color: COLORS.textGray,
  },
  cartRowActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cartRowQtyText: {
    marginHorizontal: 10,
    fontWeight: 'bold',
    fontSize: 13,
  },
  totalBlock: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 20,
    marginTop: 10,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.dark,
  },
  totalValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  checkoutForm: {
    marginTop: 10,
  },
  paymentSelector: {
    flexDirection: 'row',
    marginVertical: 10,
    backgroundColor: COLORS.gray,
    borderRadius: 8,
    padding: 4,
  },
  payOption: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 6,
  },
  payOptionActive: {
    backgroundColor: COLORS.primary,
  },
  payOptionText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.dark,
  },
  payOptionTextActive: {
    color: COLORS.light,
  },
  priceRecap: {
    backgroundColor: COLORS.gray,
    borderRadius: 10,
    padding: 16,
    marginVertical: 15,
  },
  recapRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  recapLabel: {
    color: COLORS.textGray,
    fontSize: 13,
  },
  recapVal: {
    color: COLORS.dark,
    fontSize: 13,
    fontWeight: '500',
  },
  recapRowBorder: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    marginTop: 4,
  },
  recapLabelBold: {
    color: COLORS.dark,
    fontSize: 15,
    fontWeight: 'bold',
  },
  recapValBold: {
    color: COLORS.primary,
    fontSize: 17,
    fontWeight: 'bold',
  },
  footerTabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 60,
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    borderTopWidth: 1,
    borderTopColor: '#962020',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  tabBarItem: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBarItemText: {
    color: '#ECC3C3',
    fontSize: 14,
    fontWeight: '600',
  },
  tabBarItemTextActive: {
    color: COLORS.light,
    fontWeight: 'bold',
  },
  badgeCount: {
    position: 'absolute',
    top: -4,
    right: -10,
    backgroundColor: COLORS.light,
    borderRadius: 8,
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeCountText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: 'bold',
  },
});
