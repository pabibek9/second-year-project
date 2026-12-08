// send money
import React, { useState, useRef } from 'react';
import { IS_WEB } from '../services/platform';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
  Share,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ShieldCheck,
  Building2,
  User,
  CheckCircle2,
  Share2,
  Wallet,
  ArrowRight,
  Sparkles,
  AlertCircle,
  Fingerprint,
  Lock,
  X,
} from 'lucide-react-native';
import { UserProfile, Transaction } from '../types';
import { ratoDb } from '../services/ratoDb';
import { securityService, BiometricStatus } from '../services/securityService';
import { PinKeypadModal } from './PinKeypadModal';

export interface TransferRecipient {
  recipientUid: string;
  merchantName: string;
  accountNumber: string;
  phone?: string;
  email?: string;
  accountType?: string;
  amount?: number;
  intentId?: string;
  isGatewayCheckout?: boolean;
  orderId?: string;
  productName?: string;
  projectId?: string;
  developerId?: string;
}

interface TransferScreenProps {
  recipient: TransferRecipient;
  user: UserProfile;
  availableBalance: number;
  onBack: () => void;
  onTransferSuccess: (amount: number, txn: Transaction) => void;
}

export const TransferScreen: React.FC<TransferScreenProps> = ({
  recipient,
  user,
  availableBalance,
  onBack,
  onTransferSuccess,
}) => {
  const initialAmt = recipient.amount && recipient.amount > 0 ? String(recipient.amount) : '';
  const [amount, setAmount] = useState(initialAmt);
  const [remarks, setRemarks] = useState(
    recipient.isGatewayCheckout && recipient.productName ? recipient.productName : ''
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [completedTxn, setCompletedTxn] = useState<Transaction | null>(null);
  const [showPinModal, setShowPinModal] = useState(false);

  const [showAuthSheet, setShowAuthSheet] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isBioAuthenticating, setIsBioAuthenticating] = useState(false);
  const [bioStatus, setBioStatus] = useState<BiometricStatus | null>(null);

  React.useEffect(() => {
    (async () => {
      try {
        const status = await securityService.checkBiometrics();
        setBioStatus(status);
      } catch (e) {}
    })();
  }, []);

  const isSubmittingRef = useRef(false);
  const isTransferCompleteRef = useRef(false);
  const idempotencyKeyRef = useRef<string>(
    `p2p_${user.uid}_${recipient.recipientUid}_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`
  );

  const numAmount = parseFloat(amount) || 0;
  const isInsufficient = numAmount > availableBalance;

  const getInitials = (name: string) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const balanceBeforeRef = useRef(availableBalance);

  const executeTransferNow = async () => {
    if (!isSubmittingRef.current) balanceBeforeRef.current = availableBalance;
    if (isTransferCompleteRef.current) return;
    if (isSubmittingRef.current && isProcessing) {
      console.warn('Blocked duplicate executeTransferNow call');
      return;
    }

    isSubmittingRef.current = true;
    setIsProcessing(true);
    setErrorMsg(null);

    try {
      const senderName = `${user.firstName} ${user.lastName}`.trim() || 'User';
      let resultTxn: Transaction;

      const isGateway =
        recipient.isGatewayCheckout ||
        recipient.recipientUid.startsWith('pay_') ||
        recipient.recipientUid.startsWith('intent_') ||
        (!!recipient.intentId && !recipient.intentId.startsWith('p2p_'));

      if (isGateway) {
        const intentId = recipient.intentId || recipient.recipientUid;
        resultTxn = await ratoDb.confirmPayment(user.uid, senderName, intentId, numAmount, recipient.merchantName);
      } else {
        const res = await ratoDb.executeP2PTransfer(
          user.uid,
          senderName,
          recipient.recipientUid,
          recipient.merchantName,
          numAmount,
          remarks.trim() || undefined,
          idempotencyKeyRef.current
        );
        resultTxn = res.senderTxn;
      }

      await securityService.saveRecentRecipient(recipient);

      isTransferCompleteRef.current = true;
      setIsProcessing(false);
      setCompletedTxn(resultTxn);
    } catch (err: any) {
      isSubmittingRef.current = false;
      setIsProcessing(false);
      setErrorMsg(err.message || 'Transfer failed. Please try again.');
    }
  };

  const handleInitiateTransfer = async () => {
    if (isSubmittingRef.current || isProcessing || isTransferCompleteRef.current) {
      console.warn('Blocked duplicate handleInitiateTransfer call');
      return;
    }

    setErrorMsg(null);
    if (!numAmount || numAmount <= 0) {
      setErrorMsg('Please enter an amount greater than Rs. 0');
      return;
    }
    if (numAmount > availableBalance) {
      setErrorMsg(
        `Insufficient funds. Your available balance is Rs. ${availableBalance.toFixed(2)}.`
      );
      return;
    }
    if (recipient.recipientUid === user.uid) {
      setErrorMsg('You cannot transfer money to your own account.');
      return;
    }

    setIsProcessing(false);
    isSubmittingRef.current = false;
    if (IS_WEB) {
      await executeTransferNow();
      return;
    }
    setShowAuthSheet(true);
  };

  const handleSelectMpinOption = () => {
    setShowAuthSheet(false);
    setShowPinModal(true);
  };

  const handleSelectBiometricOption = async () => {
    setAuthError(null);
    setIsBioAuthenticating(true);
    try {
      const bioRes = await securityService.authenticateBiometrics(
        `Authorize payment of Rs. ${numAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} to ${recipient.merchantName}`
      );
      setIsBioAuthenticating(false);
      if (bioRes.success) {
        setShowAuthSheet(false);
        await executeTransferNow();
      } else {
        setAuthError(
          bioRes.error === 'Authentication cancelled'
            ? 'Biometric authorization was cancelled.'
            : (bioRes.error || 'Biometric verification failed. Please try again or use Bank MPIN.')
        );
      }
    } catch (err: any) {
      setIsBioAuthenticating(false);
      setAuthError(err.message || 'Biometric authentication failed. Please use Bank MPIN.');
    }
  };

  const handleFinish = () => {
    if (completedTxn) {
      onTransferSuccess(numAmount, completedTxn);
    } else {
      onBack();
    }
  };

  const handleShareReceipt = async () => {
    if (!completedTxn) return;
    try {
      const receiptMessage = `
=================================
       RATO PAY TRANSFER RECEIPT
=================================
Transaction ID : ${completedTxn.id}
Amount         : Rs. ${numAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} NPR
Paid To        : ${recipient.merchantName}
Recipient A/C  : ${recipient.accountNumber || 'â€”'}
Paid From      : ${user.firstName} ${user.lastName}
Sender A/C     : ${user.accountNumber}
Remarks        : ${remarks || 'P2P Transfer'}
Date & Time    : ${completedTxn.date}
Status         : CLEARED (Live Network)
Network        : Rato Pay Banking Services
=================================
Sent securely via Rato Pay Mobile
`;
      await Share.share({
        message: receiptMessage.trim(),
        title: `Transfer Receipt ${completedTxn.id}`,
      });
    } catch (e) {
      console.warn('Share error:', e);
    }
  };

  if (completedTxn) {
    return (
      <SafeAreaView style={styles.receiptSafeArea}>
        <StatusBar barStyle="dark-content" />
        <ScrollView style={styles.scroll} contentContainerStyle={styles.receiptContent}>
          {}
          <View style={styles.successIconBox}>
            <CheckCircle2 size={64} color="#059669" />
          </View>

          <Text style={styles.receiptTitle}>Transfer Successful!</Text>
          <Text style={styles.receiptAmount}>
            Rs. {numAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </Text>
          <Text style={styles.receiptCurrency}>NEPALESE RUPEES (NPR)</Text>

          {}
          <View style={styles.receiptCard}>
            <View style={styles.receiptRow}>
              <Text style={styles.receiptLabel}>Transaction Ref</Text>
              <Text style={styles.receiptValMono}>{completedTxn.id}</Text>
            </View>
            <View style={styles.receiptDivider} />

            <View style={styles.receiptRow}>
              <Text style={styles.receiptLabel}>Paid To</Text>
              <Text style={styles.receiptValBold}>{recipient.merchantName}</Text>
            </View>
            <View style={styles.receiptRow}>
              <Text style={styles.receiptLabel}>Recipient A/C</Text>
              <Text style={styles.receiptValMono}>{recipient.accountNumber || 'â€”'}</Text>
            </View>
            <View style={styles.receiptDivider} />

            <View style={styles.receiptRow}>
              <Text style={styles.receiptLabel}>Paid From</Text>
              <Text style={styles.receiptValBold}>
                {user.firstName} {user.lastName}
              </Text>
            </View>
            <View style={styles.receiptRow}>
              <Text style={styles.receiptLabel}>Sender A/C</Text>
              <Text style={styles.receiptValMono}>{user.accountNumber}</Text>
            </View>
            <View style={styles.receiptDivider} />

            {remarks ? (
              <>
                <View style={styles.receiptRow}>
                  <Text style={styles.receiptLabel}>Remarks</Text>
                  <Text style={styles.receiptValBold}>{remarks}</Text>
                </View>
                <View style={styles.receiptDivider} />
              </>
            ) : null}

            <View style={styles.receiptRow}>
              <Text style={styles.receiptLabel}>Fee</Text>
              <Text style={styles.receiptFeeFree}>Rs. 0.00 (Free Sandbox)</Text>
            </View>
            <View style={styles.receiptRow}>
              <Text style={styles.receiptLabel}>Remaining Balance</Text>
              <Text style={styles.receiptValBold}>
                Rs.{' '}
                {Math.max(0, balanceBeforeRef.current - numAmount).toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                })}
              </Text>
            </View>
          </View>

          {}
          <View style={styles.receiptActions}>
            <TouchableOpacity
              style={styles.shareBtn}
              onPress={handleShareReceipt}
              activeOpacity={0.85}
            >
              <Share2 size={18} color="#0f172a" />
              <Text style={styles.shareBtnText}>Share Receipt</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.doneBtn} onPress={handleFinish} activeOpacity={0.9}>
              <Text style={styles.doneBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const isCheckout = recipient.isGatewayCheckout;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.7}>
          <ArrowLeft size={22} color="#09090b" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{isCheckout ? 'Checkout' : 'Send Money'}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {}
        {isCheckout ? (
          <View style={styles.checkoutCard}>
            <View style={styles.checkoutCardHeader}>
              <Building2 size={16} color="#dc2626" />
              <Text style={styles.checkoutCardTitle}>Payment Request</Text>
            </View>

            <View style={styles.checkoutRow}>
              <Text style={styles.checkoutLabel}>Merchant</Text>
              <Text style={styles.checkoutValue}>{recipient.merchantName}</Text>
            </View>

            {recipient.productName ? (
              <View style={styles.checkoutRow}>
                <Text style={styles.checkoutLabel}>Item / Product</Text>
                <Text style={styles.checkoutValue}>{recipient.productName}</Text>
              </View>
            ) : null}

            {recipient.orderId ? (
              <View style={styles.checkoutRow}>
                <Text style={styles.checkoutLabel}>Order Reference</Text>
                <Text style={styles.checkoutValueMono}>{recipient.orderId}</Text>
              </View>
            ) : null}

            {recipient.amount && recipient.amount > 0 ? (
              <View style={[styles.checkoutRow, styles.checkoutAmountRow]}>
                <Text style={styles.checkoutLabel}>Amount Due</Text>
                <Text style={styles.checkoutAmountVal}>
                  Rs. {recipient.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {}
        <View style={styles.recipientCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{getInitials(recipient.merchantName)}</Text>
          </View>
          <View style={styles.recipientInfo}>
            <View style={styles.recipientNameRow}>
              <Text style={styles.recipientName} numberOfLines={1}>
                {recipient.merchantName}
              </Text>
              <ShieldCheck size={16} color="#059669" />
            </View>
            {recipient.accountNumber ? (
              <Text style={styles.recipientAcc}>A/C #{recipient.accountNumber}</Text>
            ) : null}
            {recipient.phone ? (
              <Text style={styles.recipientPhone}>{recipient.phone}</Text>
            ) : null}
          </View>
          <View style={styles.verifiedPill}>
            <Text style={styles.verifiedText}>
              {isCheckout ? 'Merchant' : recipient.accountType === 'Business' ? 'Business' : 'Rato Pay'}
            </Text>
          </View>
        </View>

        {}
        <View style={styles.amountSection}>
          <Text style={styles.amountLabel}>
            {isCheckout ? 'PAYMENT AMOUNT (NPR)' : 'TRANSFER AMOUNT (NPR)'}
          </Text>
          <View style={styles.amountInputRow}>
            <Text style={styles.nprPrefix}>Rs.</Text>
            <TextInput
              style={[styles.amountInput, isCheckout && initialAmt ? { color: '#64748b' } : null]}
              value={
                isCheckout && initialAmt
                  ? (Number(amount) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })
                  : amount
              }
              onChangeText={(txt) => {
                if (isCheckout && initialAmt) return; // locked for gateway checkout
                setAmount(txt);
                setErrorMsg(null);
              }}
              placeholder="0.00"
              placeholderTextColor="#cbd5e1"
              keyboardType="decimal-pad"
              autoFocus={!initialAmt && !isCheckout}
              editable={!(isCheckout && !!initialAmt)}
            />
            {isCheckout && initialAmt ? (
              <Lock size={16} color="#94a3b8" style={{ marginLeft: 8 }} />
            ) : null}
          </View>

          {}
          {!isCheckout ? (
            <View style={styles.chipRow}>
              {['100', '500', '1000', '2500', '5000'].map((chip) => (
                <TouchableOpacity
                  key={chip}
                  style={[styles.chip, amount === chip && styles.chipActive]}
                  onPress={() => {
                    setAmount(chip);
                    setErrorMsg(null);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.chipText, amount === chip && styles.chipTextActive]}>
                    +{chip}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
        </View>

        {}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>REMARKS / PURPOSE (OPTIONAL)</Text>
          <TextInput
            style={styles.remarksInput}
            value={remarks}
            onChangeText={setRemarks}
            placeholder="e.g. Lunch, Groceries, Rent, Project"
            placeholderTextColor="#94a3b8"
            maxLength={60}
          />
        </View>

        {}
        <View style={styles.sourceCard}>
          <View style={styles.sourceLeft}>
            <View style={styles.walletIconBox}>
              <Wallet size={18} color="#dc2626" />
            </View>
            <View>
              <Text style={styles.sourceTitle}>Primary Titanium Wallet</Text>
              <Text style={styles.sourceSub}>
                Available: Rs. {availableBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </Text>
            </View>
          </View>
          <View style={styles.freeBadge}>
            <Text style={styles.freeBadgeText}>0% Fee</Text>
          </View>
        </View>

        <View style={styles.actionGroup}>
          {}
          {errorMsg ? (
            <View style={styles.errorBox}>
              <AlertCircle size={16} color="#dc2626" />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {}
          <TouchableOpacity
            style={[
              styles.submitBtn,
              (isProcessing || isSubmittingRef.current || isTransferCompleteRef.current || isInsufficient || numAmount <= 0) &&
                styles.submitBtnDisabled,
            ]}
            onPress={handleInitiateTransfer}
            disabled={isProcessing || isSubmittingRef.current || isTransferCompleteRef.current || isInsufficient || numAmount <= 0}
            activeOpacity={0.9}
          >
            {isProcessing ? (
              <View style={styles.btnRow}>
                <ActivityIndicator size="small" color="#ffffff" />
                <Text style={styles.submitBtnText}>Processing Transfer...</Text>
              </View>
            ) : (
              <View style={styles.btnRow}>
                <ShieldCheck size={18} color="#ffffff" />
                <Text style={styles.submitBtnText}>
                  {numAmount > 0
                    ? `Pay Rs. ${numAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
                    : 'Enter Amount to Pay'}
                </Text>
                <ArrowRight size={18} color="#ffffff" />
              </View>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      {}
      <Modal
        visible={showAuthSheet}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!isProcessing && !isBioAuthenticating) {
            setShowAuthSheet(false);
          }
        }}
      >
        <View style={styles.authSheetOverlay}>
          <View style={styles.authSheetContainer}>
            {}
            <View style={styles.sheetHandleBar} />

            {}
            <View style={styles.authSheetHeader}>
              <View style={styles.authHeaderTitleRow}>
                <View style={styles.authHeaderIconBox}>
                  <ShieldCheck size={20} color="#dc2626" />
                </View>
                <View style={styles.authHeaderTextGroup}>
                  <Text style={styles.authSheetTitle}>Payment Authorization</Text>
                  <Text style={styles.authSheetSub}>Choose verification method to confirm</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.authCloseBtn}
                onPress={() => setShowAuthSheet(false)}
                activeOpacity={0.7}
                disabled={isProcessing || isBioAuthenticating}
              >
                <X size={18} color="#64748b" />
              </TouchableOpacity>
            </View>

            {}
            <View style={styles.authSummaryBox}>
              <Text style={styles.authSummaryLabel}>TOTAL AMOUNT</Text>
              <Text style={styles.authSummaryAmount}>
                Rs. {numAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}{' '}
                <Text style={styles.authSummaryCurrency}>NPR</Text>
              </Text>
              <View style={styles.authSummaryRecipientRow}>
                <Text style={styles.authSummaryToLabel}>To:</Text>
                <Text style={styles.authSummaryRecipientName} numberOfLines={1}>
                  {recipient.merchantName}
                </Text>
                {recipient.accountNumber ? (
                  <Text style={styles.authSummaryAcc}>(A/C #{recipient.accountNumber})</Text>
                ) : null}
              </View>
            </View>

            {}
            {authError ? (
              <View style={styles.authErrorBox}>
                <AlertCircle size={15} color="#dc2626" />
                <Text style={styles.authErrorText}>{authError}</Text>
              </View>
            ) : null}

            {}
            <Text style={styles.verificationOptionsLabel}>VERIFICATION OPTIONS</Text>

            {}
            <View style={styles.optionsList}>
              {}
              <TouchableOpacity
                style={styles.verificationOptionCard}
                onPress={handleSelectMpinOption}
                activeOpacity={0.75}
                disabled={isProcessing || isBioAuthenticating}
              >
                <View style={[styles.optionIconCircle, { backgroundColor: '#fee2e2' }]}>
                  <Lock size={22} color="#dc2626" />
                </View>
                <View style={styles.optionTextContainer}>
                  <View style={styles.optionTitleRow}>
                    <Text style={styles.optionTitle}>Option A: Bank MPIN</Text>
                    <View style={styles.optionTagRed}>
                      <Text style={styles.optionTagRedText}>4 Digits</Text>
                    </View>
                  </View>
                  <Text style={styles.optionSub}>
                    Enter your secret 4-digit bank transaction PIN
                  </Text>
                </View>
                <ArrowRight size={18} color="#94a3b8" />
              </TouchableOpacity>

              {}
              <TouchableOpacity
                style={[
                  styles.verificationOptionCard,
                  isBioAuthenticating && styles.optionCardActive,
                ]}
                onPress={handleSelectBiometricOption}
                activeOpacity={0.75}
                disabled={isProcessing || isBioAuthenticating}
              >
                <View style={[styles.optionIconCircle, { backgroundColor: '#eff6ff' }]}>
                  {isBioAuthenticating ? (
                    <ActivityIndicator size="small" color="#2563eb" />
                  ) : (
                    <Fingerprint size={24} color="#2563eb" />
                  )}
                </View>
                <View style={styles.optionTextContainer}>
                  <View style={styles.optionTitleRow}>
                    <Text style={styles.optionTitle}>
                      Option B:{' '}
                      {bioStatus?.biometricType && bioStatus.biometricType !== 'None'
                        ? bioStatus.biometricType
                        : 'Biometrics'}
                    </Text>
                    <View style={styles.optionTagBlue}>
                      <Text style={styles.optionTagBlueText}>Instant</Text>
                    </View>
                  </View>
                  <Text style={styles.optionSub}>
                    {isBioAuthenticating
                      ? 'Scanning biometrics...'
                      : 'Face ID or Fingerprint instant verification'}
                  </Text>
                </View>
                <ArrowRight size={18} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {}
            <View style={styles.authSecurityFooter}>
              <ShieldCheck size={14} color="#059669" />
              <Text style={styles.authSecurityFooterText}>
                Protected by Rato Pay 256-Bit Hardware Security
              </Text>
            </View>
          </View>
        </View>
      </Modal>

      {}
      <PinKeypadModal
        isOpen={showPinModal}
        onClose={() => {
          setShowPinModal(false);
          isSubmittingRef.current = false;
          setIsProcessing(false);
        }}
        onSuccess={() => {
          setShowPinModal(false);
          executeTransferNow();
        }}
        mode="verify"
        title="Enter Bank MPIN"
        subtitle={`Verify your 4-digit PIN to send Rs. ${numAmount.toLocaleString('en-IN')} to ${recipient.merchantName}`}
        showBiometricOption={true}
        onUseBiometric={async () => {
          if (isSubmittingRef.current || isProcessing || isTransferCompleteRef.current) return;
          setShowPinModal(false);
          try {
            const bioRes = await securityService.authenticateBiometrics(
              `Authorize payment of Rs. ${numAmount.toLocaleString('en-IN')} to ${recipient.merchantName}`
            );
            if (bioRes.success) {
              await executeTransferNow();
            } else {
              setShowPinModal(true);
            }
          } catch (e) {
            setShowPinModal(true);
          }
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  receiptSafeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 16,
    paddingBottom: 40,
  },
  actionGroup: {
    marginTop: 'auto',
    paddingTop: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
  },
  checkoutCard: {
    backgroundColor: '#fff7f7',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#fecaca',
    padding: 14,
    marginBottom: 14,
  },
  checkoutCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  checkoutCardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#dc2626',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  checkoutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 5,
    borderTopWidth: 1,
    borderTopColor: '#fee2e2',
  },
  checkoutLabel: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
    flex: 1,
  },
  checkoutValue: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '600',
    flex: 2,
    textAlign: 'right',
  },
  checkoutValueMono: {
    fontSize: 12,
    color: '#374151',
    fontFamily: 'monospace',
    flex: 2,
    textAlign: 'right',
  },
  checkoutAmountRow: {
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1.5,
    borderTopColor: '#fca5a5',
  },
  checkoutAmountVal: {
    fontSize: 17,
    fontWeight: '800',
    color: '#dc2626',
    flex: 2,
    textAlign: 'right',
  },
  recipientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fee2e2',
    borderWidth: 1.5,
    borderColor: '#fca5a5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#dc2626',
  },
  recipientInfo: {
    flex: 1,
  },
  recipientNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  recipientName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  recipientAcc: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
    fontFamily: 'monospace',
    fontWeight: '600',
  },
  recipientPhone: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 1,
  },
  verifiedPill: {
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  verifiedText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#16a34a',
  },
  amountSection: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 16,
  },
  amountLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 1,
    marginBottom: 12,
  },
  amountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: '#dc2626',
    paddingBottom: 8,
    marginBottom: 16,
  },
  nprPrefix: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0f172a',
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 36,
    fontWeight: '900',
    color: '#0f172a',
    paddingVertical: 0,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  chipActive: {
    backgroundColor: '#dc2626',
    borderColor: '#dc2626',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  chipTextActive: {
    color: '#ffffff',
  },
  fieldSection: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  remarksInput: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 13,
    color: '#0f172a',
  },
  sourceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 16,
  },
  sourceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  walletIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  sourceSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 1,
  },
  freeBadge: {
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  freeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#16a34a',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fee2e2',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: '#dc2626',
    fontWeight: '600',
  },
  submitBtn: {
    backgroundColor: '#dc2626',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#dc2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  submitBtnDisabled: {
    backgroundColor: '#cbd5e1',
    shadowOpacity: 0,
    elevation: 0,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  receiptContent: {
    padding: 24,
    alignItems: 'center',
    paddingBottom: 40,
  },
  successIconBox: {
    marginTop: 20,
    marginBottom: 16,
  },
  receiptTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 6,
  },
  receiptAmount: {
    fontSize: 34,
    fontWeight: '900',
    color: '#0f172a',
  },
  receiptCurrency: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 1,
    marginBottom: 28,
  },
  receiptCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
    marginBottom: 28,
  },
  receiptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
  },
  receiptDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 4,
  },
  receiptLabel: {
    fontSize: 13,
    color: '#64748b',
  },
  receiptValBold: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  receiptValMono: {
    fontSize: 12,
    fontFamily: 'monospace',
    fontWeight: '700',
    color: '#334155',
  },
  receiptFeeFree: {
    fontSize: 13,
    fontWeight: '700',
    color: '#059669',
  },
  receiptActions: {
    width: '100%',
    flexDirection: 'row',
    gap: 12,
  },
  shareBtn: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  shareBtnText: {
    color: '#0f172a',
    fontSize: 14,
    fontWeight: '700',
  },
  doneBtn: {
    flex: 1,
    backgroundColor: '#0f172a',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  authSheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(9, 9, 11, 0.65)',
    justifyContent: 'flex-end',
  },
  authSheetContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 12,
    paddingBottom: 36,
    paddingHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 12,
  },
  sheetHandleBar: {
    width: 44,
    height: 4,
    backgroundColor: '#cbd5e1',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  authSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  authHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  authHeaderIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  authHeaderTextGroup: {
    flex: 1,
  },
  authSheetTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  authSheetSub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  authCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  authSummaryBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 16,
  },
  authSummaryLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 1,
    marginBottom: 4,
  },
  authSummaryAmount: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0f172a',
    marginBottom: 6,
  },
  authSummaryCurrency: {
    fontSize: 13,
    fontWeight: '700',
    color: '#dc2626',
  },
  authSummaryRecipientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  authSummaryToLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  authSummaryRecipientName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  authSummaryAcc: {
    fontSize: 12,
    color: '#64748b',
  },
  authErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  authErrorText: {
    fontSize: 12,
    color: '#dc2626',
    fontWeight: '600',
    flex: 1,
  },
  verificationOptionsLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  optionsList: {
    gap: 12,
    marginBottom: 16,
  },
  verificationOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    padding: 14,
    gap: 12,
  },
  optionCardActive: {
    borderColor: '#2563eb',
    backgroundColor: '#f8fafc',
  },
  optionIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTextContainer: {
    flex: 1,
  },
  optionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  optionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  optionTagRed: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  optionTagRedText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#dc2626',
  },
  optionTagBlue: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  optionTagBlueText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2563eb',
  },
  optionSub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  authSecurityFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 4,
  },
  authSecurityFooterText: {
    fontSize: 11,
    color: '#059669',
    fontWeight: '600',
  },
});

