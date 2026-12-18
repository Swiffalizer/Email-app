// Document attachments: an interactive card with name, type and size, an
// on-device preview and a (simulated) download. Links inside previews are inert.
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FILE_ICONS, formatSize, IconButton } from '@/components/bits';
import type { Attachment } from '@/core/types';
import { haptics } from '@/interaction/haptics';
import { showToast } from '@/interaction/toast';
import type { Palette } from '@/theme/palette';

type Doc = Extract<Attachment, { kind: 'pdf' | 'doc' | 'sheet' | 'other' }>;

const TYPE_LABEL: Record<Doc['kind'], string> = { pdf: 'PDF', doc: 'Document', sheet: 'Spreadsheet', other: 'File' };

export function docMeta(att: Doc) {
  const pages = att.pages?.length;
  return [TYPE_LABEL[att.kind], formatSize(att.sizeKb), pages ? `${pages} page${pages > 1 ? 's' : ''}` : null].filter(Boolean).join(' · ');
}

export function DocumentCard({ att, p }: { att: Doc; p: Palette }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: att.kind === 'pdf' ? '#E5484D' : p.accent }]}>
          <Ionicons name={FILE_ICONS[att.kind] as never} size={22} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.name, { color: p.text }]} numberOfLines={2}>
            {att.name}
          </Text>
          <Text style={{ color: p.textMuted, fontSize: 13, marginTop: 2 }}>{docMeta(att)}</Text>
        </View>
      </View>
      <View style={styles.btns}>
        <Btn
          p={p}
          icon="eye-outline"
          label="Preview"
          primary
          onPress={() => {
            haptics.impact('light');
            setOpen(true);
          }}
        />
        <Btn
          p={p}
          icon="download-outline"
          label="Download"
          onPress={() => {
            haptics.success();
            showToast({ message: `${att.name} saved to Files (simulated)`, icon: 'download-outline' });
          }}
        />
      </View>
      {open ? <DocPreview att={att} p={p} onClose={() => setOpen(false)} /> : null}
    </View>
  );
}

function Btn({ p, icon, label, onPress, primary }: { p: Palette; icon: string; label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.btn, { backgroundColor: primary ? p.accent : p.surfaceAlt, opacity: pressed ? 0.7 : 1 }]}
    >
      <Ionicons name={icon as never} size={17} color={primary ? p.accentText : p.text} />
      <Text style={{ color: primary ? p.accentText : p.text, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

function DocPreview({ att, p, onClose }: { att: Doc; p: Palette; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible animationType="slide" onRequestClose={onClose} presentationStyle="fullScreen">
      <View style={{ flex: 1, backgroundColor: p.dark ? '#0B0B0F' : '#E9E6E1', paddingTop: insets.top }}>
        <View style={styles.previewTop}>
          <IconButton name="close" color={p.text} size={26} label="Close preview" onPress={onClose} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: p.text, fontWeight: '700' }} numberOfLines={1}>
              {att.name}
            </Text>
            <Text style={{ color: p.textMuted, fontSize: 12 }}>{docMeta(att)}</Text>
          </View>
        </View>
        <Text style={[styles.safeNote, { color: p.textMuted }]}>Previewed on your device. Scripts and links in the file are disabled.</Text>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: insets.bottom + 30 }}>
          {(att.pages ?? [{ lines: ['Preview not available for this file type.'] }]).map((pg, i) => (
            <View key={i} style={styles.page} accessibilityLabel={`Page ${i + 1}`}>
              {pg.heading ? <Text style={styles.pageHeading}>{pg.heading}</Text> : null}
              {pg.lines.map((l, j) => (
                <Text key={j} style={styles.pageLine} selectable>
                  {l}
                </Text>
              ))}
              <Text style={styles.pageNo}>{i + 1}</Text>
            </View>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 14, gap: 12 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  icon: { width: 44, height: 52, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15, fontWeight: '700' },
  btns: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 12 },
  previewTop: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8 },
  safeNote: { fontSize: 12, paddingHorizontal: 20 },
  page: {
    backgroundColor: '#fff',
    borderRadius: 6,
    padding: 24,
    minHeight: 300,
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 2,
  },
  pageHeading: { fontSize: 20, fontWeight: '700', color: '#1B1A22', marginBottom: 6 },
  pageLine: { fontSize: 14, color: '#33323A', lineHeight: 21 },
  pageNo: { position: 'absolute', bottom: 12, right: 16, fontSize: 11, color: '#999' },
});
