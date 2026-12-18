// Shipping and receipt emails get a structured card: status, delivery window,
// items and total. All values come from the email itself.
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatMoney } from '@/core/contentKind';
import type { OrderInfo } from '@/core/types';
import type { Palette } from '@/theme/palette';
import { confirmOpen } from './safeLinks';

export const STAGES = ['Ordered', 'Shipped', 'Out for delivery', 'Delivered'];

export function StageBar({ stage, p, compact }: { stage: number; p: Palette; compact?: boolean }) {
  return (
    <View style={{ gap: 6 }} accessibilityLabel={`Status: ${STAGES[stage]}`}>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {STAGES.map((s, i) => (
          <View key={s} style={{ flex: 1, height: compact ? 4 : 6, borderRadius: 3, backgroundColor: i <= stage ? p.success : p.border }} />
        ))}
      </View>
      {!compact ? (
        <View style={{ flexDirection: 'row' }}>
          {STAGES.map((s, i) => (
            <Text
              key={s}
              style={{ flex: 1, fontSize: 11, color: i === stage ? p.text : p.textMuted, fontWeight: i === stage ? '700' : '400' }}
            >
              {s}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function OrderCard({ order, p }: { order: OrderInfo; p: Palette }) {
  const shipping = order.kind === 'shipping';
  return (
    <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
      <View style={styles.top}>
        <Ionicons name={shipping ? 'cube-outline' : 'receipt-outline'} size={22} color={p.accent} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: p.text, fontWeight: '700', fontSize: 16 }}>
            {shipping ? STAGES[order.stage ?? 0] : `Receipt · ${order.merchant}`}
          </Text>
          <Text style={{ color: p.textMuted, fontSize: 13 }}>Order {order.orderNo}</Text>
        </View>
        {shipping && order.eta ? (
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: p.textMuted, fontSize: 11 }}>Arrives</Text>
            <Text style={{ color: p.text, fontWeight: '700' }}>{order.eta}</Text>
          </View>
        ) : null}
      </View>
      {shipping ? <StageBar stage={order.stage ?? 0} p={p} /> : null}
      {shipping && order.carrier ? (
        <Text style={{ color: p.textMuted, fontSize: 13 }} selectable>
          {order.carrier}
          {order.tracking ? ` · ${order.tracking}` : ''}
        </Text>
      ) : null}
      <View style={{ gap: 6 }}>
        {order.items.map((it, i) => (
          <View key={i} style={styles.item}>
            <Text style={{ color: p.text, flex: 1 }} selectable>
              {it.qty > 1 ? `${it.qty} × ` : ''}
              {it.name}
            </Text>
            <Text style={{ color: p.textMuted }}>{formatMoney(it.price * it.qty, order.currency)}</Text>
          </View>
        ))}
        <View style={[styles.item, { borderTopWidth: StyleSheet.hairlineWidth, borderColor: p.border, paddingTop: 8 }]}>
          <Text style={{ color: p.text, fontWeight: '700', flex: 1 }}>Total</Text>
          <Text style={{ color: p.text, fontWeight: '700' }}>{formatMoney(order.total, order.currency)}</Text>
        </View>
        {order.paidWith ? <Text style={{ color: p.textMuted, fontSize: 12 }}>Paid with {order.paidWith}</Text> : null}
      </View>
      {order.trackingUrl ? (
        <Pressable
          onPress={() => confirmOpen(order.trackingUrl!, 'tracking link')}
          accessibilityRole="link"
          style={({ pressed }) => [styles.track, { borderColor: p.border, opacity: pressed ? 0.6 : 1 }]}
        >
          <Ionicons name="navigate-outline" size={16} color={p.accent} />
          <Text style={{ color: p.accent, fontWeight: '700' }}>Track package</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 14 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  item: { flexDirection: 'row', gap: 10 },
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
  },
});
