// card view
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AlertCircle, Fingerprint, Lock, ShieldCheck, X } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ratoDb } from '../services/ratoDb';
import { securityService } from '../services/securityService';
import { CardView, RevealedCard } from '../types';
import { PinKeypadModal } from './PinKeypadModal';


const VISIBLE_SECONDS = 30;

interface Props {
  visible: boolean;
  card: CardView | null;
  onClose: () => void;
}

type Phase = 'checking' | 'loading' | 'shown' | 'error';


export const CardDetailsSheet: React.FC<Props> = ({ visible, card, onClose }) => {
  const [phase, setPhase] = useState<Phase>('checking');
  const [details, setDetails] = useState<RevealedCard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showPin, setShowPin] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(VISIBLE_SECONDS);
  const cardIdRef = useRef<string | null>(null);

  const reveal = useCallback(async (id: string) => {
    setPhase('loading');
    try {
      const d = await ratoDb.revealCard(id);
      if (cardIdRef.current !== id) return; // closed while loading
      setDetails(d);
      setSecondsLeft(VISIBLE_SECONDS);
      setPhase('shown');
    } catch (e: any) {
      if (cardIdRef.current !== id) return;
      setError(e?.message || 'Could not load the card details.');
      setPhase('error');
    }
  }, []);

  const unlock = useCallback(
    async (id: string) => {
      setPhase('checking');
      setError(null);
      try {
        const prefs = await securityService.getSecurityPreferences();
        const bio = await securityService.checkBiometrics();
        if (prefs.biometricsEnabled && bio.canAuthenticate) {
          const result = await securityService.authenticateBiometrics('Show your card details');
          if (cardIdRef.current !== id) return;
          if (result.success) return void (await reveal(id));
        }
        if (cardIdRef.current === id) setShowPin(true); // no biometrics, or the person chose the PIN
      } catch (e: any) {
        if (cardIdRef.current === id) setShowPin(true);
      }
    },
    [reveal],
  );

  useEffect(() => {
    if (visible && card) {
      cardIdRef.current = card.id;
      void unlock(card.id);
    } else {
      cardIdRef.current = null;
      setDetails(null);
      setShowPin(false);
      setError(null);
    }
  }, [visible, card, unlock]);

  useEffect(() => {
    if (phase !== 'shown') return;
    if (secondsLeft <= 0) {
      onClose();
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, secondsLeft, onClose]);

  if (!visible || !card) return null;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <ShieldCheck size={18} color="#dc2626" />
              <Text style={styles.title}>Card details</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close">
              <X size={20} color="#9ca3af" />
            </TouchableOpacity>
          </View>

          {phase === 'shown' && details ? (
            <View>
              <LinearGradient colors={['#180507', '#3f090d', '#7f1219', '#0d0d0f']} start={{ x: 0.1, y: 0.1 }} end={{ x: 0.9, y: 0.9 }} style={styles.face}>
                <Text style={styles.brand}>RATO <Text style={styles.brandWhite}>PAY</Text></Text>
                <Text style={styles.number} selectable>{details.number}</Text>
                <View style={styles.row}>
                  <View>
                    <Text style={styles.label}>EXPIRES</Text>
                    <Text style={styles.value} selectable>{details.expiry}</Text>
                  </View>
                  <View>
                    <Text style={styles.label}>CVC</Text>
                    <Text style={styles.value} selectable>{details.cvc}</Text>
                  </View>
                  <View style={{ flex: 1, alignItems: 'flex-end' }}>
                    <Text style={styles.label}>NAME</Text>
                    <Text style={styles.value} numberOfLines={1}>{details.holderName}</Text>
                  </View>
                </View>
              </LinearGradient>
              <View style={styles.timerRow}>
                <Lock size={14} color="#6b7280" />
                <Text style={styles.timerText}>Hidden again in {secondsLeft}s. Nothing is saved on this phone.</Text>
              </View>
              <Text style={styles.hint}>
                Type these into a website's Rato Pay checkout. Only Rato Pay checkouts can charge this card, and never share it with anyone.
              </Text>
            </View>
          ) : phase === 'error' ? (
            <View style={styles.center}>
              <AlertCircle size={28} color="#dc2626" />
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.retryBtn} onPress={() => card && void unlock(card.id)} activeOpacity={0.85}>
                <Text style={styles.retryText}>Try again</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.center}>
              {phase === 'loading' ? <ActivityIndicator color="#dc2626" /> : <Fingerprint size={34} color="#dc2626" />}
              <Text style={styles.waitText}>{phase === 'loading' ? 'Loading your cardâ€¦' : 'Confirm it is you to see the details'}</Text>
            </View>
          )}
        </View>
      </View>

      <PinKeypadModal
        isOpen={showPin}
        onClose={() => {
          setShowPin(false);
          onClose();
        }}
        onSuccess={() => {
          setShowPin(false);
          if (card) void reveal(card.id);
        }}
        mode="verify"
        title="Enter your PIN"
        subtitle="To show your card details"
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.6)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 32,
    minHeight: 280,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 17, fontWeight: '800', color: '#111827' },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#f3f4f6', alignItems: 'center', justifyContent: 'center' },
  face: { borderRadius: 18, padding: 20, gap: 18 },
  brand: { color: '#fca5a5', fontSize: 15, fontWeight: '900', letterSpacing: 2 },
  brandWhite: { color: '#ffffff' },
  number: { color: '#ffffff', fontSize: 22, fontWeight: '700', letterSpacing: 2, fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 24 },
  label: { color: '#d4d4d8', fontSize: 9, fontWeight: '700', letterSpacing: 1.2, marginBottom: 3 },
  value: { color: '#ffffff', fontSize: 15, fontWeight: '700', letterSpacing: 1 },
  timerRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14 },
  timerText: { color: '#6b7280', fontSize: 12, fontWeight: '600' },
  hint: { color: '#6b7280', fontSize: 12, lineHeight: 18, marginTop: 8 },
  center: { alignItems: 'center', justifyContent: 'center', paddingVertical: 36, gap: 14 },
  waitText: { color: '#374151', fontSize: 14, fontWeight: '600', textAlign: 'center' },
  errorText: { color: '#b91c1c', fontSize: 14, textAlign: 'center', paddingHorizontal: 12 },
  retryBtn: { backgroundColor: '#dc2626', borderRadius: 12, paddingHorizontal: 22, paddingVertical: 11 },
  retryText: { color: '#ffffff', fontWeight: '800' },
});

