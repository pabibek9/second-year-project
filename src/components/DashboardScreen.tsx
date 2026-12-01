// wallet home
import React, { useState, useEffect } from 'react';
import { NativeOnly } from './NativeOnly';
import { DesktopSidebar } from './DesktopSidebar';
import { DesktopHome } from './DesktopHome';
import * as Clipboard from 'expo-clipboard';
import { useWebLayout } from '../services/layout';
import appConfig from '../../app.json';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  StyleSheet,
  Modal,
  Switch,
  Alert,
} from 'react-native';
import {
  Eye,
  EyeOff,
  Copy,
  Check,
  QrCode,
  Plus,
  FileText,
  ReceiptText,
  CreditCard,
  PieChart,
  Lock,
  ArrowRight,
  Laptop,
  Landmark,
  Store,
  LayoutDashboard,
  LineChart,
  LogOut,
  Sliders,
  Building2,
  Settings as SettingsIcon,
  ShieldCheck,
  User,
  Smartphone,
  Key,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownLeft,
  AlertTriangle,
  X,
  Search,
  Fingerprint,
  Info,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { UserProfile, Transaction, CardView } from '../types';
import { securityService, BiometricStatus } from '../services/securityService';
import { PinKeypadModal } from './PinKeypadModal';

interface DashboardScreenProps {
  user: UserProfile;
  transactions: Transaction[];
  onOpenScanPay: () => void;
  onOpenSendMoney: () => void;
  onOpenDeposit: () => void;
  onOpenBills: () => void;
  onOpenCards: () => void;
  onSignOut: () => void;
  
  cards: CardView[];
  onShowCardDetails: (card: CardView) => void;
  onSetCardFrozen: (card: CardView, frozen: boolean) => Promise<void>;
  onSetCardOnline: (card: CardView, enabled: boolean) => Promise<void>;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  user,
  transactions,
  onOpenScanPay,
  onOpenSendMoney,
  onOpenDeposit,
  onOpenBills,
  onOpenCards,
  onSignOut,
  cards,
  onShowCardDetails,
  onSetCardFrozen,
  onSetCardOnline,
}) => {
  const [currentNav, setCurrentNav] = useState<'home' | 'cards' | 'analytics' | 'settings'>('home');
  const { isDesktop, isWide } = useWebLayout();
  const homeContentStyle = isDesktop ? styles.contentHome : isWide ? styles.contentTablet : undefined;
  const narrowContentStyle = isDesktop ? styles.contentNarrow : isWide ? styles.contentTablet : undefined;
  const [hideBalance, setHideBalance] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [showAllTxn, setShowAllTxn] = useState(false);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);

  const [customLimit, setCustomLimit] = useState(user.monthlyCap || 10000);
  const [editingLimit, setEditingLimit] = useState(false);
  const [limitInput, setLimitInput] = useState(String(user.monthlyCap || 10000));

  const card = cards[0] ?? null;
  const isCardFrozen = card?.status === 'frozen';
  const isOnlineEnabled = card ? card.onlinePayments : true;
  const [cardBusy, setCardBusy] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);
  const changeCard = async (change: () => Promise<void>) => {
    setCardBusy(true);
    setCardError(null);
    try {
      await change();
    } catch (e: any) {
      setCardError(e?.message || 'Could not update the card. Try again.');
    } finally {
      setCardBusy(false);
    }
  };

  const [biometricsEnabled, setBiometricsEnabled] = useState(true);
  const [pinRequired, setPinRequired] = useState(true);
  const [bioStatus, setBioStatus] = useState<BiometricStatus | null>(null);

  const [showPinModal, setShowPinModal] = useState(false);
  const [pinModalMode, setPinModalMode] = useState<'verify' | 'setup'>('verify');
  const [pinModalTitle, setPinModalTitle] = useState('Enter Bank PIN');
  const [pinModalSubtitle, setPinModalSubtitle] = useState('');
  const [onPinSuccessCallback, setOnPinSuccessCallback] = useState<(() => void) | null>(null);

  const [analyticsSearch, setAnalyticsSearch] = useState('');
  const [analyticsFilter, setAnalyticsFilter] = useState<'ALL' | 'INFLOW' | 'OUTFLOW'>('ALL');

  useEffect(() => {
    (async () => {
      const prefs = await securityService.getSecurityPreferences();
      setBiometricsEnabled(prefs.biometricsEnabled);
      setPinRequired(prefs.pinRequired);

      const bStatus = await securityService.checkBiometrics();
      setBioStatus(bStatus);
    })();
  }, []);

  const handleCopyAccountNumber = () => {
    if (user.accountNumber) void Clipboard.setStringAsync(user.accountNumber).catch(() => undefined);
    setCopiedAccount(true);
    setTimeout(() => setCopiedAccount(false), 1600);
  };

  const handleToggleBiometrics = (targetValue: boolean) => {
    if (!targetValue) {
      securityService.setBiometricsEnabled(false);
      setBiometricsEnabled(false);
      return;
    }

    setPinModalMode('verify');
    setPinModalTitle('Verify Bank PIN');
    setPinModalSubtitle('Enter your 4-digit Bank PIN to activate Biometrics');
    setOnPinSuccessCallback(() => async () => {
      setShowPinModal(false);
      const bioRes = await securityService.authenticateBiometrics(
        'Verify identity to link Face ID / Fingerprint with Rato Pay'
      );
      if (bioRes.success) {
        await securityService.setBiometricsEnabled(true);
        setBiometricsEnabled(true);
      } else {
        Alert.alert(
          'Biometrics Cancelled',
          bioRes.error || 'Biometrics could not be verified. Bank PIN remains active.'
        );
      }
    });
    setShowPinModal(true);
  };

  const handleOpenChangePin = () => {
    setPinModalMode('setup');
    setPinModalTitle('Set 4-Digit Bank PIN');
    setPinModalSubtitle('Create a new 4-digit PIN for authorizing transactions');
    setOnPinSuccessCallback(() => () => {
      setShowPinModal(false);
      Alert.alert('PIN Updated', 'Your 4-digit Bank Transaction PIN has been successfully saved.');
    });
    setShowPinModal(true);
  };

  const getTxnIcon = (iconName: string, isCredit: boolean) => {
    if (isCredit) {
      return <Landmark size={20} color="#059669" />;
    }
    switch (iconName) {
      case 'laptop':
        return <Laptop size={20} color="#09090b" />;
      case 'bank':
        return <Landmark size={20} color="#059669" />;
      default:
        return <Store size={20} color="#dc2626" />;
    }
  };

  const spendPercent = Math.min(100, Math.round(((user.monthlySpend || 0) / customLimit) * 100));
  const displayedTransactions = showAllTxn ? transactions : transactions.slice(0, 4);

  const totalInflow = transactions
    .filter((t) => t.amount > 0)
    .reduce((sum, t) => sum + t.amount, 0);
  const totalOutflow = transactions
    .filter((t) => t.amount < 0)
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const filteredAnalyticsTxns = transactions.filter((t) => {
    let matchesType = true;
    if (analyticsFilter === 'INFLOW') matchesType = t.amount > 0;
    if (analyticsFilter === 'OUTFLOW') matchesType = t.amount < 0;

    if (!analyticsSearch.trim()) return matchesType;
    const q = analyticsSearch.toLowerCase();
    const matchesSearch =
      t.merchant.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      t.id.toLowerCase().includes(q);

    return matchesType && matchesSearch;
  });

  const renderTitaniumCard = () => (
    <View style={styles.cardSection}>
      <LinearGradient
        colors={
          isCardFrozen
            ? ['#27272a', '#3f3f46', '#18181b', '#09090b']
            : ['#180507', '#3f090d', '#7f1219', '#0d0d0f']
        }
        start={{ x: 0.1, y: 0.1 }}
        end={{ x: 0.9, y: 0.9 }}
        style={[styles.titaniumCard, isCardFrozen && styles.frozenCardBorder]}
      >
        {}
        <View style={styles.cardTopRow}>
          <Text style={styles.cardBrandText}>
            RATO <Text style={styles.cardBrandWhite}>PAY</Text>
          </Text>
          <View style={[styles.titaniumBadge, isCardFrozen && styles.frozenBadge]}>
            <Text style={styles.titaniumBadgeText}>
              {isCardFrozen ? 'FROZEN' : 'TITANIUM'}
            </Text>
          </View>
        </View>

        {}
        <View style={styles.balanceSection}>
          <View style={styles.balanceHeader}>
            <Text style={styles.balanceLabel}>AVAILABLE BALANCE</Text>
            <TouchableOpacity
              style={styles.eyeToggleBtn}
              onPress={() => setHideBalance(!hideBalance)}
              activeOpacity={0.8}
            >
              {hideBalance ? (
                <EyeOff size={14} color="#d4d4d8" />
              ) : (
                <Eye size={14} color="#d4d4d8" />
              )}
              <Text style={styles.eyeToggleText}>{hideBalance ? 'Show' : 'Hide'}</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.balanceText}>
            {hideBalance
              ? 'Rs. â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢'
              : `Rs. ${(user.balance || 0).toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`}
          </Text>
        </View>

        {}
        <View style={styles.chipRow}>
          <View style={styles.chipFrame}>
            <View style={styles.chipInner}>
              <View style={styles.chipPad} />
              <View style={styles.chipPad} />
              <View style={styles.chipPad} />
              <View style={styles.chipPad} />
              <View style={styles.chipPad} />
              <View style={styles.chipPad} />
            </View>
          </View>

          <View style={styles.cardNumberContainer}>
            <Text style={styles.cardNumberText}>
              {card ? `â€¢â€¢â€¢â€¢ â€¢â€¢â€¢â€¢ â€¢â€¢â€¢â€¢ ${card.last4}` : 'Issuing your cardâ€¦'}
            </Text>
            <NativeOnly>
            <TouchableOpacity
              onPress={() => card && onShowCardDetails(card)}
              disabled={!card}
              style={styles.copyBtn}
              accessibilityLabel="Show card details"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Info size={18} color={card ? '#fca5a5' : '#52525b'} />
            </TouchableOpacity>
            </NativeOnly>
          </View>
        </View>

        {}
        <View style={styles.cardFooter}>
          <View>
            <Text style={styles.cardMetaLabel}>CARDHOLDER</Text>
            <Text style={styles.cardMetaValue}>
              {user.firstName} {user.lastName}
            </Text>
          </View>

          <View style={styles.cardFooterRight}>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.cardMetaLabel}>EXPIRES</Text>
              <Text style={styles.cardMetaValue}>{card?.expiry ?? '--/--'}</Text>
            </View>
          </View>
        </View>
      </LinearGradient>
    </View>
  );

  const homeHeader = (
          <View style={[styles.topHeader, isWide && styles.headerDesktop]}>
            <View>
              <View style={styles.greetingRow}>
                <Text style={styles.greetingText}>Good day,</Text>
                <View style={styles.accountTypeBadge}>
                  <Text style={styles.accountTypeBadgeText}>
                    {user.accountType || user.accountPurpose || 'Individual'}
                  </Text>
                </View>
              </View>
              <Text style={styles.userNameText}>
                {user.firstName} {user.lastName}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.profileHeaderBtn}
              onPress={() => setCurrentNav('settings')}
              activeOpacity={0.8}
            >
              <View style={styles.profileAvatarCircle}>
                <Text style={styles.profileAvatarText}>
                  {user.firstName ? user.firstName[0].toUpperCase() : 'U'}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
  );

  const homeCard = renderTitaniumCard();

  const homeActions = (
          <View style={styles.actionGrid}>
            <TouchableOpacity
              style={styles.actionCard}
              onPress={onOpenSendMoney}
              activeOpacity={0.85}
            >
              <View style={[styles.actionIconCircle, styles.actionSendBg]}>
                <ArrowUpRight size={20} color="#dc2626" />
              </View>
              <Text style={styles.actionLabel}>Send</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={onOpenScanPay}
              activeOpacity={0.85}
            >
              <View style={styles.actionIconCircle}>
                <QrCode size={19} color="#09090b" />
              </View>
              <Text style={styles.actionLabel}>Scan QR</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={onOpenDeposit}
              activeOpacity={0.85}
            >
              <View style={styles.actionIconCircle}>
                <FileText size={19} color="#09090b" />
              </View>
              <Text style={styles.actionLabel}>Request</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={onOpenBills}
              activeOpacity={0.85}
            >
              <View style={styles.actionIconCircle}>
                <ReceiptText size={19} color="#09090b" />
              </View>
              <Text style={styles.actionLabel}>Bills</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => setCurrentNav('cards')}
              activeOpacity={0.85}
            >
              <View style={styles.actionIconCircle}>
                <CreditCard size={19} color="#09090b" />
              </View>
              <Text style={styles.actionLabel}>Cards</Text>
            </TouchableOpacity>
          </View>
  );

  const homeLimit = (
          <View style={styles.limitCard}>
            <View style={styles.limitHeader}>
              <View style={styles.limitHeaderLeft}>
                <View style={styles.pieIconCircle}>
                  <PieChart size={16} color="#dc2626" />
                </View>
                <View>
                  <Text style={styles.limitTitle}>Monthly Velocity Limit</Text>
                  <Text style={styles.limitSubtitle}>
                    Rs. {(user.monthlySpend || 0).toLocaleString('en-IN', {
                      minimumFractionDigits: 2,
                    })}{' '}
                    spent of Rs.{' '}
                    {customLimit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}{' '}
                    cap
                  </Text>
                </View>
              </View>
              <View style={styles.percentBadge}>
                <Text style={styles.percentText}>{spendPercent}%</Text>
              </View>
            </View>

            {}
            <View style={styles.progressBarTrack}>
              <View style={[styles.progressBarFill, { width: `${spendPercent}%` }]} />
            </View>

            {editingLimit ? (
              <View style={styles.editLimitRow}>
                <TextInput
                  style={styles.limitInput}
                  keyboardType="numeric"
                  value={limitInput}
                  onChangeText={setLimitInput}
                />
                <TouchableOpacity
                  style={styles.saveLimitBtn}
                  onPress={() => {
                    setCustomLimit(Number(limitInput) || 10000);
                    setEditingLimit(false);
                  }}
                >
                  <Text style={styles.saveLimitText}>Save</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.limitFooter}>
                <View style={styles.limitFooterLeft}>
                  <Lock size={14} color="#dc2626" />
                  <Text style={styles.autoResetText}>Auto-resets in 12 days</Text>
                </View>
                <TouchableOpacity
                  style={styles.configureBtn}
                  onPress={() => setEditingLimit(true)}
                >
                  <Sliders size={12} color="#dc2626" />
                  <Text style={styles.configureText}>Configure Limit</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
  );

  const homeActivity = (
          <View style={styles.activitySection}>
            <View style={styles.activityHeader}>
              <Text style={styles.activityTitle}>Recent Activity</Text>
              {transactions.length > 0 && (
                <TouchableOpacity
                  style={styles.seeAllBtn}
                  onPress={() => setShowAllTxn(!showAllTxn)}
                >
                  <Text style={styles.seeAllText}>
                    {showAllTxn ? 'Show Less' : 'See All'}
                  </Text>
                  <ArrowRight size={12} color="#dc2626" />
                </TouchableOpacity>
              )}
            </View>

            {transactions.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No transactions yet</Text>
                <Text style={styles.emptyDesc}>
                  Your wallet starts at Rs. 0.00. Tap{' '}
                  <Text style={styles.emptyRed}>Request</Text> above to apply for student/test credits or{' '}
                  <Text style={styles.emptyRed}>Send</Text> to transfer.
                </Text>
              </View>
            ) : (
              <View style={styles.txnList}>
                {displayedTransactions.map((tx) => {
                  const isCredit = tx.amount > 0;
                  return (
                    <View key={tx.id} style={styles.txnRow}>
                      <View style={styles.txnLeft}>
                        <View
                          style={[
                            styles.txnIconCircle,
                            isCredit ? styles.txnIconCredit : styles.txnIconDebit,
                          ]}
                        >
                          {getTxnIcon(tx.icon, isCredit)}
                        </View>
                        <View>
                          <Text style={styles.txnMerchant}>{tx.merchant}</Text>
                          <Text style={styles.txnDate}>
                            {tx.category} â€¢ {tx.date}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.txnRight}>
                        <Text
                          style={[
                            styles.txnAmount,
                            isCredit ? styles.amountGreen : styles.amountDark,
                          ]}
                        >
                          {isCredit ? '+' : ''}Rs.{' '}
                          {Math.abs(tx.amount).toLocaleString('en-IN', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </Text>
                        <Text style={styles.txnStatus}>
                          {tx.status === 'cleared'
                            ? 'Cleared'
                            : tx.authCode
                            ? `Auth #${tx.authCode.slice(0, 6)}`
                            : 'Settled'}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
  );

  const cardsFrozenAlert = (
          <>
          {}
          {isCardFrozen && (
            <View style={styles.frozenAlert}>
              <AlertTriangle size={16} color="#f59e0b" />
              <Text style={styles.frozenAlertText}>
                Your Titanium card is currently frozen. In-store and online payments are blocked.
              </Text>
            </View>
          )}
          </>
  );

  const cardsControls = (
          <>
          {}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionHeading}>CARD CONTROLS</Text>
            <View style={styles.settingsCard}>
              <View style={styles.toggleRow}>
                <View style={styles.toggleInfo}>
                  <Text style={styles.toggleTitle}>Freeze Card</Text>
                  <Text style={styles.toggleDesc}>
                    Temporarily disable all transactions on this card
                  </Text>
                </View>
                <Switch
                  value={isCardFrozen}
                  disabled={!card || cardBusy}
                  onValueChange={(frozen) => card && changeCard(() => onSetCardFrozen(card, frozen))}
                  trackColor={{ false: '#e2e8f0', true: '#fca5a5' }}
                  thumbColor={isCardFrozen ? '#dc2626' : '#ffffff'}
                />
              </View>

              <View style={styles.settingsDivider} />

              <View style={styles.toggleRow}>
                <View style={styles.toggleInfo}>
                  <Text style={styles.toggleTitle}>Online Payments</Text>
                  <Text style={styles.toggleDesc}>Allow e-commerce & internet checkout</Text>
                </View>
                <Switch
                  value={isOnlineEnabled}
                  disabled={!card || cardBusy}
                  onValueChange={(enabled) => card && changeCard(() => onSetCardOnline(card, enabled))}
                  trackColor={{ false: '#e2e8f0', true: '#86efac' }}
                  thumbColor={isOnlineEnabled ? '#16a34a' : '#ffffff'}
                />
              </View>

            </View>
          </View>
          </>
  );

  const cardsError = (
          <>
          {cardError ? <Text style={styles.frozenAlertText}>{cardError}</Text> : null}
          </>
  );

  const cardsLimits = (
          <>
          {}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionHeading}>SANDBOX LIMITS</Text>
            <View style={styles.settingsCard}>
              <View style={styles.limitRowItem}>
                <Text style={styles.limitRowTitle}>Single transfer</Text>
                <Text style={styles.limitRowValue}>Rs. 2,00,000.00</Text>
              </View>
              <View style={styles.settingsDivider} />
              <View style={styles.limitRowItem}>
                <Text style={styles.limitRowTitle}>Single bill payment</Text>
                <Text style={styles.limitRowValue}>Rs. 1,00,000.00</Text>
              </View>
              <View style={styles.settingsDivider} />
              <View style={styles.limitRowItem}>
                <Text style={styles.limitRowTitle}>Wrong card details</Text>
                <Text style={styles.limitRowValue}>5 tries, then 15 min lock</Text>
              </View>
            </View>
          </View>
          </>
  );

  return (
    <View style={[styles.root, isDesktop && styles.rootDesktop]}>
      {isDesktop && (
        <DesktopSidebar
          current={currentNav}
          onNavigate={setCurrentNav}
          onSend={onOpenSendMoney}
          onScan={onOpenScanPay}
          onRequest={onOpenDeposit}
          onBills={onOpenBills}
          userName={`${user.firstName} ${user.lastName}`.trim() || 'Account'}
          userEmail={user.email}
          onSignOut={() => setShowSignOutConfirm(true)}
        />
      )}
      <View style={styles.mainArea}>
      {}
      {currentNav === 'home' && (
        <ScrollView style={styles.scroll} contentContainerStyle={[styles.scrollContent, homeContentStyle]}>
          {isDesktop ? (
            <DesktopHome
              user={user}
              transactions={transactions}
              cardElement={homeCard}
              limitElement={homeLimit}
              hideBalance={hideBalance}
              onToggleHide={() => setHideBalance(!hideBalance)}
              copied={copiedAccount}
              onCopyAccount={handleCopyAccountNumber}
              showAll={showAllTxn}
              onToggleShowAll={() => setShowAllTxn(!showAllTxn)}
              onSend={onOpenSendMoney}
              onScan={onOpenScanPay}
              onRequest={onOpenDeposit}
              onBills={onOpenBills}
              onCards={() => setCurrentNav('cards')}
            />
          ) : (
            <>
              {homeHeader}
              {homeCard}
              {homeActions}
              {homeLimit}
              {homeActivity}
            </>
          )}
        </ScrollView>
      )}

      {}
      {currentNav === 'cards' && (
        <ScrollView style={styles.scroll} contentContainerStyle={[styles.scrollContent, narrowContentStyle]}>
          <View style={[styles.tabHeader, isWide && styles.headerDesktop]}>
            <Text style={styles.tabHeaderTitle}>Cards & Security</Text>
            <Text style={styles.tabHeaderSub}>Manage your Titanium card and online limits</Text>
          </View>

          {isDesktop ? (
            <View style={styles.cardsColumns}>
              <View style={styles.cardsLeft}>
                {renderTitaniumCard()}
                {cardsFrozenAlert}
              </View>
              <View style={styles.cardsRight}>
                {cardsControls}
                {cardsError}
                {cardsLimits}
              </View>
            </View>
          ) : (
            <>
              {renderTitaniumCard()}
              {cardsFrozenAlert}
              {cardsControls}
              {cardsError}
              {cardsLimits}
            </>
          )}
        </ScrollView>
      )}

      {}
      {currentNav === 'analytics' && (
        <ScrollView style={styles.scroll} contentContainerStyle={[styles.scrollContent, narrowContentStyle]}>
          <View style={[styles.tabHeader, isWide && styles.headerDesktop]}>
            <Text style={styles.tabHeaderTitle}>Analytics & Ledger</Text>
            <Text style={styles.tabHeaderSub}>Real-time breakdown of inflows & outflows</Text>
          </View>

          {}
          <View style={styles.analyticsStatsRow}>
            <View style={styles.statCard}>
              <View style={styles.statIconGreen}>
                <ArrowDownLeft size={18} color="#16a34a" />
              </View>
              <Text style={styles.statLabel}>Total Inflow</Text>
              <Text style={styles.statValueGreen}>
                +Rs.{' '}
                {totalInflow.toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                })}
              </Text>
            </View>

            <View style={styles.statCard}>
              <View style={styles.statIconRed}>
                <ArrowUpRight size={18} color="#dc2626" />
              </View>
              <Text style={styles.statLabel}>Total Outflow</Text>
              <Text style={styles.statValueRed}>
                -Rs.{' '}
                {totalOutflow.toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                })}
              </Text>
            </View>
          </View>

          {}
          <View style={styles.analyticsBudgetCard}>
            <View style={styles.limitHeader}>
              <View>
                <Text style={styles.limitTitle}>Monthly Velocity Budget</Text>
                <Text style={styles.limitSubtitle}>
                  {spendPercent}% of Rs.{' '}
                  {customLimit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}{' '}
                  monthly cap
                </Text>
              </View>
              <View style={styles.percentBadge}>
                <Text style={styles.percentText}>{spendPercent}%</Text>
              </View>
            </View>
            <View style={styles.progressBarTrack}>
              <View style={[styles.progressBarFill, { width: `${spendPercent}%` }]} />
            </View>
          </View>

          {}
          <View style={styles.activitySection}>
            <View style={styles.activityHeader}>
              <Text style={styles.activityTitle}>Transaction Audit Trail</Text>
              <Text style={styles.auditCountText}>
                {filteredAnalyticsTxns.length} records
              </Text>
            </View>

            {}
            <View style={styles.analyticsFilterPills}>
              {(['ALL', 'INFLOW', 'OUTFLOW'] as const).map((filter) => (
                <TouchableOpacity
                  key={filter}
                  style={[
                    styles.analyticsFilterPill,
                    analyticsFilter === filter && styles.analyticsFilterPillActive,
                  ]}
                  onPress={() => setAnalyticsFilter(filter)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.analyticsFilterPillText,
                      analyticsFilter === filter && styles.analyticsFilterPillTextActive,
                    ]}
                  >
                    {filter === 'ALL'
                      ? 'All'
                      : filter === 'INFLOW'
                      ? 'Inflow (+)'
                      : 'Outflow (-)'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.searchRow}>
              <Search size={16} color="#71717a" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search by merchant, note, or ID..."
                placeholderTextColor="#9ca3af"
                value={analyticsSearch}
                onChangeText={setAnalyticsSearch}
              />
              {analyticsSearch ? (
                <TouchableOpacity onPress={() => setAnalyticsSearch('')}>
                  <X size={14} color="#71717a" />
                </TouchableOpacity>
              ) : null}
            </View>

            {filteredAnalyticsTxns.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No matching transactions</Text>
              </View>
            ) : (
              <View style={styles.txnList}>
                {filteredAnalyticsTxns.map((tx) => {
                  const isCredit = tx.amount > 0;
                  return (
                    <View key={tx.id} style={styles.txnRow}>
                      <View style={styles.txnLeft}>
                        <View
                          style={[
                            styles.txnIconCircle,
                            isCredit ? styles.txnIconCredit : styles.txnIconDebit,
                          ]}
                        >
                          {getTxnIcon(tx.icon, isCredit)}
                        </View>
                        <View>
                          <Text style={styles.txnMerchant}>{tx.merchant}</Text>
                          <Text style={styles.txnDate}>
                            {tx.category} â€¢ {tx.date}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.txnRight}>
                        <Text
                          style={[
                            styles.txnAmount,
                            isCredit ? styles.amountGreen : styles.amountDark,
                          ]}
                        >
                          {isCredit ? '+' : ''}Rs.{' '}
                          {Math.abs(tx.amount).toLocaleString('en-IN', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </Text>
                        <Text style={styles.txnStatus}>
                          {tx.id}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>
      )}

      {}
      {currentNav === 'settings' && (
        <ScrollView style={styles.scroll} contentContainerStyle={[styles.scrollContent, narrowContentStyle]}>
          <View style={[styles.tabHeader, isWide && styles.headerDesktop]}>
            <Text style={styles.tabHeaderTitle}>Account & Settings</Text>
            <Text style={styles.tabHeaderSub}>Security, profile, and account preferences</Text>
          </View>

          {}
          <View style={styles.profileHeroCard}>
            <View style={styles.profileHeroTop}>
              <View style={styles.profileHeroAvatar}>
                <Text style={styles.profileHeroAvatarText}>
                  {user.firstName ? user.firstName[0].toUpperCase() : 'U'}
                  {user.lastName ? user.lastName[0].toUpperCase() : ''}
                </Text>
              </View>
              <View style={styles.profileHeroInfo}>
                <View style={styles.profileHeroNameRow}>
                  <Text style={styles.profileHeroName}>
                    {user.firstName} {user.lastName}
                  </Text>
                  <View style={styles.kycBadge}>
                    <ShieldCheck size={12} color="#16a34a" />
                    <Text style={styles.kycBadgeText}>Email verified</Text>
                  </View>
                </View>
                <Text style={styles.profileHeroEmail}>{user.email}</Text>
                {user.phone ? (
                  <Text style={styles.profileHeroPhone}>{user.phone}</Text>
                ) : null}
              </View>
            </View>

            {}
            <TouchableOpacity
              style={styles.accountNumberBar}
              onPress={handleCopyAccountNumber}
              activeOpacity={0.8}
            >
              <View>
                <Text style={styles.accBarLabel}>RATO PAY ACCOUNT NUMBER</Text>
                <Text style={styles.accBarVal}>{user.accountNumber || '9801234567'}</Text>
              </View>
              <View style={styles.accBarCopyBox}>
                {copiedAccount ? (
                  <Check size={16} color="#16a34a" />
                ) : (
                  <Copy size={16} color="#64748b" />
                )}
                <Text style={styles.accBarCopyText}>
                  {copiedAccount ? 'Copied!' : 'Copy'}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {}
          <NativeOnly>
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionHeading}>SECURITY CONTROLS</Text>
            <View style={styles.settingsCard}>
              {}
              <View style={styles.toggleRow}>
                <View style={styles.toggleInfo}>
                  <View style={styles.toggleTitleRow}>
                    <Fingerprint size={16} color="#dc2626" />
                    <Text style={styles.toggleTitle}>Biometric Authentication</Text>
                  </View>
                  <Text style={styles.toggleDesc}>
                    {bioStatus && !bioStatus.canAuthenticate
                      ? 'Fingerprint or face approval is not available here, so your PIN is used'
                      : `Use ${bioStatus?.biometricType || 'your fingerprint or face'} to approve transfers`}
                  </Text>
                </View>
                <Switch
                  value={biometricsEnabled}
                  onValueChange={handleToggleBiometrics}
                  trackColor={{ false: '#e2e8f0', true: '#86efac' }}
                  thumbColor={biometricsEnabled ? '#16a34a' : '#ffffff'}
                />
              </View>

              <View style={styles.settingsDivider} />

              {}
              <TouchableOpacity
                style={styles.settingActionRow}
                onPress={handleOpenChangePin}
                activeOpacity={0.7}
              >
                <View style={styles.toggleInfo}>
                  <View style={styles.toggleTitleRow}>
                    <Key size={16} color="#dc2626" />
                    <Text style={styles.toggleTitle}>Create / Change Bank MPIN</Text>
                  </View>
                  <Text style={styles.toggleDesc}>
                    Manage the 4-digit MPIN used for instant login & transfers
                  </Text>
                </View>
                <ArrowRight size={16} color="#94a3b8" />
              </TouchableOpacity>

              <View style={styles.settingsDivider} />

              <View style={styles.toggleRow}>
                <View style={styles.toggleInfo}>
                  <View style={styles.toggleTitleRow}>
                    <ShieldCheck size={16} color="#16a34a" />
                    <Text style={styles.toggleTitle}>Require PIN for Transfers</Text>
                  </View>
                  <Text style={styles.toggleDesc}>
                    Verify security PIN when biometrics is unavailable
                  </Text>
                </View>
                <Switch
                  value={pinRequired}
                  onValueChange={async (v) => {
                    await securityService.setPinRequired(v);
                    setPinRequired(v);
                  }}
                  trackColor={{ false: '#e2e8f0', true: '#86efac' }}
                  thumbColor={pinRequired ? '#16a34a' : '#ffffff'}
                />
              </View>

            </View>
          </View>
          </NativeOnly>

          {}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionHeading}>APPLICATION & SYSTEM</Text>
            <View style={styles.settingsCard}>
              <NativeOnly>
              <View style={styles.infoRowItem}>
                <Text style={styles.infoRowLabel}>Hardware Biometrics</Text>
                <View style={styles.livePill}>
                  <View
                    style={[
                      styles.liveDot,
                      { backgroundColor: bioStatus?.canAuthenticate ? '#16a34a' : '#f59e0b' },
                    ]}
                  />
                  <Text
                    style={[
                      styles.livePillText,
                      { color: bioStatus?.canAuthenticate ? '#16a34a' : '#b45309' },
                    ]}
                  >
                    {bioStatus?.canAuthenticate
                      ? `${bioStatus.biometricType} Ready`
                      : 'PIN Protected'}
                  </Text>
                </View>
              </View>
              <View style={styles.settingsDivider} />
              </NativeOnly>
              <View style={styles.infoRowItem}>
                <Text style={styles.infoRowLabel}>Balance updates</Text>
                <View style={styles.livePill}>
                  <View style={styles.liveDot} />
                  <Text style={styles.livePillText}>Live</Text>
                </View>
              </View>
              <View style={styles.settingsDivider} />
              <View style={styles.infoRowItem}>
                <Text style={styles.infoRowLabel}>App version</Text>
                <Text style={styles.infoRowVal}>{appConfig.expo.version}</Text>
              </View>
            </View>
          </View>

          {}
          <View style={styles.signOutSection}>
            <TouchableOpacity
              style={styles.bigSignOutBtn}
              onPress={() => setShowSignOutConfirm(true)}
              activeOpacity={0.85}
            >
              <LogOut size={18} color="#ffffff" />
              <Text style={styles.bigSignOutText}>Sign Out of Rato Pay</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}
      </View>

      {}
      <Modal
        visible={showSignOutConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSignOutConfirm(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.confirmModalCard}>
            <View style={styles.confirmModalIconCircle}>
              <LogOut size={24} color="#dc2626" />
            </View>

            <Text style={styles.confirmModalTitle}>Sign Out?</Text>
            <Text style={styles.confirmModalDesc}>
              Are you sure you want to sign out of your Rato Pay account? You will need to sign in again to access your wallet.
            </Text>

            <View style={styles.confirmModalActions}>
              <TouchableOpacity
                style={styles.cancelModalBtn}
                onPress={() => setShowSignOutConfirm(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelModalText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmSignOutBtn}
                onPress={() => {
                  setShowSignOutConfirm(false);
                  onSignOut();
                }}
                activeOpacity={0.85}
              >
                <Text style={styles.confirmSignOutText}>Sign Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {}
      <PinKeypadModal
        isOpen={showPinModal}
        onClose={() => setShowPinModal(false)}
        onSuccess={() => {
          if (onPinSuccessCallback) {
            onPinSuccessCallback();
          } else {
            setShowPinModal(false);
          }
        }}
        mode={pinModalMode}
        title={pinModalTitle}
        subtitle={pinModalSubtitle}
      />

      {}
      {!isDesktop && (
      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => setCurrentNav('home')}
          activeOpacity={0.7}
        >
          <LayoutDashboard
            size={20}
            color={currentNav === 'home' ? '#dc2626' : '#71717a'}
          />
          <Text style={[styles.navLabel, currentNav === 'home' && styles.navLabelActive]}>
            Home
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => setCurrentNav('cards')}
          activeOpacity={0.7}
        >
          <CreditCard
            size={20}
            color={currentNav === 'cards' ? '#dc2626' : '#71717a'}
          />
          <Text style={[styles.navLabel, currentNav === 'cards' && styles.navLabelActive]}>
            Cards
          </Text>
        </TouchableOpacity>

        {}
        <View style={styles.centerScanWrapper}>
          <TouchableOpacity
            style={styles.centerScanBtn}
            onPress={onOpenScanPay}
            activeOpacity={0.9}
          >
            <QrCode size={24} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.centerScanLabel}>Scan</Text>
        </View>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => setCurrentNav('analytics')}
          activeOpacity={0.7}
        >
          <LineChart
            size={20}
            color={currentNav === 'analytics' ? '#dc2626' : '#71717a'}
          />
          <Text style={[styles.navLabel, currentNav === 'analytics' && styles.navLabelActive]}>
            Analytics
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => setCurrentNav('settings')}
          activeOpacity={0.7}
        >
          <SettingsIcon
            size={20}
            color={currentNav === 'settings' ? '#dc2626' : '#71717a'}
          />
          <Text style={[styles.navLabel, currentNav === 'settings' && styles.navLabelActive]}>
            Settings
          </Text>
        </TouchableOpacity>
      </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#f9f9fb',
  },
  rootDesktop: {
    flexDirection: 'row',
    backgroundColor: '#f4f5f8',
  },
  mainArea: {
    flex: 1,
    minWidth: 0,
  },
  contentHome: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingBottom: 48,
  },
  contentNarrow: {
    width: '100%',
    maxWidth: 1000,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingBottom: 48,
  },
  contentTablet: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingBottom: 96,
  },
  headerDesktop: {
    paddingTop: 32,
  },
  cardsColumns: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 24,
  },
  cardsLeft: {
    width: 440,
  },
  cardsRight: {
    flex: 1,
    minWidth: 0,
  },

  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 96,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 12,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  greetingText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#dc2626',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  userNameText: {
    fontSize: 26,
    fontWeight: '800',
    color: '#09090b',
    letterSpacing: -0.5,
    marginTop: 2,
  },
  profileHeaderBtn: {
    padding: 2,
  },
  profileAvatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fee2e2',
    borderWidth: 1.5,
    borderColor: '#fca5a5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileAvatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#dc2626',
  },
  accountTypeBadge: {
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: '#fecaca',
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  accountTypeBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#dc2626',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  cardSection: {
    paddingHorizontal: 16,
    marginTop: 6,
  },
  titaniumCard: {
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#27272a',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  frozenCardBorder: {
    borderColor: '#71717a',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardBrandText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#dc2626',
    letterSpacing: 2,
  },
  cardBrandWhite: {
    color: '#ffffff',
  },
  titaniumBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  frozenBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    borderColor: '#f59e0b',
  },
  titaniumBadgeText: {
    color: '#d4d4d8',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  balanceSection: {
    marginVertical: 14,
  },
  balanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  balanceLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#a1a1aa',
    letterSpacing: 1.5,
  },
  eyeToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(24, 24, 27, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(63, 63, 70, 0.7)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  eyeToggleText: {
    color: '#d4d4d8',
    fontSize: 11,
    fontWeight: '600',
  },
  balanceText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 8,
  },
  chipFrame: {
    width: 44,
    height: 32,
    borderRadius: 6,
    backgroundColor: '#9ca3af',
    padding: 2,
  },
  chipInner: {
    flex: 1,
    backgroundColor: 'rgba(24, 24, 27, 0.5)',
    borderRadius: 3,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
    padding: 2,
  },
  chipPad: {
    width: '30%',
    height: '42%',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: 1,
  },
  cardNumberContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardNumberText: {
    color: '#e4e4e7',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 2,
  },
  copyBtn: {
    padding: 4,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(63, 63, 70, 0.8)',
    marginTop: 4,
  },
  cardFooterRight: {
    flexDirection: 'row',
    gap: 16,
  },
  cvvContainer: {
    alignItems: 'flex-start',
  },
  cardMetaLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#a1a1aa',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  cardMetaValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  actionGrid: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 16,
    marginTop: 16,
  },
  actionCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  actionSendBg: {
    backgroundColor: '#fee2e2',
    borderColor: '#fca5a5',
  },
  actionIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f4f4f5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  actionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#09090b',
    textAlign: 'center',
  },
  limitCard: {
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  limitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  limitHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  pieIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  limitTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#09090b',
  },
  limitSubtitle: {
    fontSize: 11,
    color: '#71717a',
    marginTop: 1,
  },
  percentBadge: {
    backgroundColor: '#f4f4f5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  percentText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#09090b',
  },
  progressBarTrack: {
    height: 8,
    backgroundColor: '#f4f4f5',
    borderRadius: 4,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 10,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#dc2626',
    borderRadius: 4,
  },
  editLimitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  limitInput: {
    flex: 1,
    height: 36,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 6,
    paddingHorizontal: 10,
    fontSize: 12,
    color: '#09090b',
  },
  saveLimitBtn: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 6,
  },
  saveLimitText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  limitFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  limitFooterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  autoResetText: {
    fontSize: 11,
    color: '#71717a',
  },
  configureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  configureText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#dc2626',
  },
  activitySection: {
    paddingHorizontal: 16,
    marginTop: 16,
  },
  activityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  activityTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#09090b',
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  seeAllText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#dc2626',
  },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3f3f46',
  },
  emptyDesc: {
    fontSize: 11,
    color: '#71717a',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 16,
  },
  emptyRed: {
    color: '#dc2626',
    fontWeight: '700',
  },
  txnList: {
    gap: 8,
  },
  txnRow: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  txnLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  txnIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txnIconCredit: {
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
  },
  txnIconDebit: {
    backgroundColor: '#f4f4f5',
    borderColor: '#e5e7eb',
  },
  txnMerchant: {
    fontSize: 13,
    fontWeight: '700',
    color: '#09090b',
  },
  txnDate: {
    fontSize: 11,
    color: '#71717a',
    marginTop: 1,
  },
  txnRight: {
    alignItems: 'flex-end',
  },
  txnAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
  amountGreen: {
    color: '#059669',
  },
  amountDark: {
    color: '#09090b',
  },
  txnStatus: {
    fontSize: 10,
    color: '#a1a1aa',
    marginTop: 1,
  },
  tabHeader: {
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 12,
  },
  tabHeaderTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#09090b',
    letterSpacing: -0.5,
  },
  tabHeaderSub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  frozenAlert: {
    marginHorizontal: 16,
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fef3c7',
    borderRadius: 12,
    padding: 12,
  },
  frozenAlertText: {
    flex: 1,
    fontSize: 12,
    color: '#b45309',
    fontWeight: '500',
    lineHeight: 16,
  },
  sectionContainer: {
    marginHorizontal: 16,
    marginTop: 20,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  settingsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  settingActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  toggleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  toggleInfo: {
    flex: 1,
    paddingRight: 12,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
  },
  toggleDesc: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
    lineHeight: 15,
  },
  settingsDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 6,
  },
  limitRowItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  limitRowTitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#334155',
  },
  limitRowValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  analyticsStatsRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    marginTop: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  statIconGreen: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#ecfdf5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statIconRed: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#fef2f2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },
  statValueGreen: {
    fontSize: 16,
    fontWeight: '800',
    color: '#16a34a',
    marginTop: 2,
  },
  statValueRed: {
    fontSize: 16,
    fontWeight: '800',
    color: '#dc2626',
    marginTop: 2,
  },
  analyticsBudgetCard: {
    marginHorizontal: 16,
    marginTop: 14,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
  },
  auditCountText: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
  },
  analyticsFilterPills: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  analyticsFilterPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  analyticsFilterPillActive: {
    backgroundColor: '#dc2626',
    borderColor: '#dc2626',
  },
  analyticsFilterPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },
  analyticsFilterPillTextActive: {
    color: '#ffffff',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    height: 42,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: '#0f172a',
    paddingVertical: 0,
  },
  profileHeroCard: {
    marginHorizontal: 16,
    marginTop: 6,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  profileHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  profileHeroAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#fee2e2',
    borderWidth: 2,
    borderColor: '#fca5a5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileHeroAvatarText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#dc2626',
  },
  profileHeroInfo: {
    flex: 1,
  },
  profileHeroNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  profileHeroName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  kycBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  kycBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#16a34a',
  },
  profileHeroEmail: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  profileHeroPhone: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 1,
  },
  accountNumberBar: {
    marginTop: 16,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  accBarLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 0.8,
  },
  accBarVal: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: 1,
    marginTop: 2,
  },
  accBarCopyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  accBarCopyText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  infoRowItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  infoRowLabel: {
    fontSize: 13,
    color: '#475569',
  },
  infoRowVal: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0f172a',
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16a34a',
  },
  livePillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#16a34a',
  },
  signOutSection: {
    paddingHorizontal: 16,
    marginTop: 28,
  },
  bigSignOutBtn: {
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    shadowColor: '#dc2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  bigSignOutText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  confirmModalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  confirmModalIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  confirmModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 6,
  },
  confirmModalDesc: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  confirmModalActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  cancelModalBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelModalText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  confirmSignOutBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#dc2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmSignOutText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 64,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  navLabel: {
    fontSize: 11,
    color: '#71717a',
    marginTop: 2,
  },
  navLabelActive: {
    color: '#dc2626',
    fontWeight: '700',
  },
  centerScanWrapper: {
    flex: 1,
    alignItems: 'center',
    top: -12,
  },
  centerScanBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#dc2626',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#ffffff',
    shadowColor: '#dc2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  centerScanLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#dc2626',
    marginTop: 2,
  },
});

