import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO, isMatch } from "date-fns";
import {
  ChevronDown,
  Droplet,
  SprayCan,
  ChevronUp,
  MoreHorizontal,
  Search,
  X,
} from "lucide-react-native";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Animated,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text, XStack, YStack } from "tamagui";
import { GlassBackdrop } from "@/components/GlassBackdrop";
import { PageTitleBar } from "@/components/PageTitleBar";
import {
  TabScreenFrame,
  useFloatingTabInset,
} from "@/components/TabScreenFrame";
import { useCosmetics } from "@/context/cosmetics";
import { useIntl } from "@/context/intl";
import { useTheme } from "@/context/theme";
import {
  isProductHistoryEntry,
  matchesJournalHistory,
  matchesProductCategory,
  recordedProductOptions,
  showsJournalTimeline,
  type JournalCategoryFilter,
  type JournalHistoryFilter,
} from "@/utils/journal-history";
import {
  productAreas,
  productAreaKey,
  cosmeticNameKey,
  type ProductArea,
} from "@/utils/product-area";
import {
  deleteSkinJournalEntry,
  localDataQueryKeys,
  readSkinJournal,
  saveSkinJournalEntry,
  skinObservations,
  areaSymptoms,
  type JournalDraft,
  type SkinJournalEntry,
  type SkinObservation,
} from "@/utils/local-data";

const labels = {
  period: "journal.trackPeriod",
  product: "journal.trackProduct",
} as const;
const filters = {
  all: "journal.all",
  period: "journal.period",
  product: "journal.products",
} as const;
const tracks = ["period", "product"] as const;

function Control({
  label,
  onPress,
  selected,
  primary = false,
  ghost = false,
  disabled = false,
  wide = false,
  children,
  leadingIcon,
  displayLabel,
  outlinePill = false,
}: {
  label: string;
  onPress: () => void;
  selected?: boolean;
  primary?: boolean;
  ghost?: boolean;
  disabled?: boolean;
  wide?: boolean;
  children?: ReactNode;
  leadingIcon?: ReactNode;
  displayLabel?: string;
  outlinePill?: boolean;
}) {
  const { colors } = useTheme();
  const filled = primary || selected;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      aria-pressed={selected}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.control,
        wide && styles.wide,
        {
          minHeight: primary || ghost ? 56 : 44,
          borderRadius: ghost
            ? 28
            : primary || selected !== undefined
              ? 22
              : 16,
          backgroundColor: filled ? colors.primary : colors.card,
          opacity: disabled ? 0.55 : pressed ? 0.8 : 1,
        },
        outlinePill && {
          backgroundColor: filled ? colors.primary : "transparent",
          borderWidth: 1,
          borderColor: filled ? colors.primary : colors.border,
          borderRadius: 22,
          minHeight: 40,
        },
        ghost && {
          zIndex: 0,
          width: "100%",
          paddingLeft: 20,
          paddingRight: 24,
          minHeight: 52,
          backgroundColor: "transparent",
          borderWidth: 1,
          borderColor: colors.border + "88",
        },
      ]}
    >
      {ghost && <GlassBackdrop radius={28} />}
      {leadingIcon}
      <Text
        style={ghost ? styles.actionLabel : undefined}
        flex={ghost ? 1 : undefined}
        textAlign={ghost ? "left" : "center"}
        fontSize={ghost ? 16 : 14}
        lineHeight={ghost ? 22 : 19}
        fontWeight={ghost || (outlinePill && !selected) ? "500" : "600"}
        color={ghost ? colors.text : filled ? colors.onPrimary : colors.text}
      >
        {displayLabel ?? label}
      </Text>
      {children}
    </Pressable>
  );
}

function HistoryFilterButton({
  label,
  value,
  onPress,
  testID,
}: {
  label: string;
  value: string;
  onPress: () => void;
  testID: string;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minWidth: 0,
        minHeight: 52,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border + "88",
        backgroundColor: colors.card,
        opacity: pressed ? 0.8 : 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
      })}
    >
      <YStack flex={1} minWidth={0}>
        <Text
          fontSize={12}
          lineHeight={16}
          color={colors.subtext}
          textAlign="left"
        >
          {label}
        </Text>
        <Text
          fontSize={14}
          lineHeight={19}
          color={colors.text}
          numberOfLines={2}
          textAlign="left"
        >
          {value}
        </Text>
      </YStack>
      <ChevronDown size={16} color={colors.tint} />
    </Pressable>
  );
}

function Sheet({
  children,
  close,
  title,
}: {
  children: ReactNode;
  close: () => void;
  title: string;
}) {
  const { colors } = useTheme();
  const { t } = useIntl();
  const [viewport, setViewport] = useState<{ height: number; top: number }>();
  const drag = useRef(new Animated.Value(0)).current;
  const closeRef = useRef(close);
  closeRef.current = close;
  const swipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) =>
        dy > 8 && dy > Math.abs(dx),
      onPanResponderGrant: () => drag.stopAnimation(),
      onPanResponderMove: (_, { dy }) => drag.setValue(Math.max(0, dy)),
      onPanResponderRelease: (_, { dy, vy }) => {
        if (dy >= 72 || (dy > 28 && vy > 0.7)) {
          drag.setValue(0);
          closeRef.current();
        } else {
          Animated.spring(drag, {
            toValue: 0,
            speed: 22,
            bounciness: 0,
            useNativeDriver: Platform.OS !== "web",
          }).start();
        }
      },
      onPanResponderTerminate: () => drag.setValue(0),
    }),
  ).current;
  useEffect(() => {
    if (Platform.OS !== "web" || !window.visualViewport) return;
    const screen = window.visualViewport;
    const update = () =>
      setViewport({ height: screen.height, top: screen.offsetTop });
    update();
    screen.addEventListener("resize", update);
    screen.addEventListener("scroll", update);
    return () => {
      screen.removeEventListener("resize", update);
      screen.removeEventListener("scroll", update);
    };
  }, []);
  return (
    <Modal animationType="fade" transparent onRequestClose={close}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        enabled={Platform.OS !== "web"}
        style={[styles.overlay, viewport ?? { flex: 1 }]}
      >
        <Pressable
          accessible={false}
          style={[StyleSheet.absoluteFill, styles.backdrop]}
          onPress={close}
        />
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              backgroundColor: colors.background,
              transform: [{ translateY: drag }],
            },
          ]}
        >
          <SafeAreaView edges={["bottom"]} style={styles.sheetContent}>
            <View
              {...swipe.panHandlers}
              testID="journal-sheet-handle"
              style={[
                styles.sheetHeader,
                Platform.OS === "web" && { touchAction: "none" as const },
              ]}
            >
              <View
                accessible={false}
                style={[styles.grabber, { backgroundColor: colors.subtext }]}
              />
              <XStack alignItems="center" gap={8}>
                <Text
                  flex={1}
                  fontSize={20}
                  fontWeight="700"
                  color={colors.text}
                >
                  {title}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("common.cancel")}
                  style={styles.icon}
                  onPress={close}
                >
                  <X size={22} color={colors.text} />
                </Pressable>
              </XStack>
            </View>
            {children}
          </SafeAreaView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Editor({
  initial,
  close,
  save,
  pending,
  error,
}: {
  initial: JournalDraft;
  close: () => void;
  save: (entry: JournalDraft) => void;
  pending: boolean;
  error: boolean;
}) {
  const { colors, colorScheme } = useTheme();
  const { t } = useIntl();
  const { products } = useCosmetics();
  const [entry, set] = useState(initial);
  const [note, setNote] = useState(Boolean(entry.note));
  const scroll = useRef<ScrollView>(null);
  const noteInput = useRef<TextInput>(null);
  const nameInput = useRef<TextInput>(null);
  const nameY = useRef(0);
  function revealInput() {
    if (noteInput.current?.isFocused())
      scroll.current?.scrollToEnd({ animated: false });
    if (nameInput.current?.isFocused())
      scroll.current?.scrollTo({
        y: Math.max(0, nameY.current - 40),
        animated: false,
      });
  }
  const product = entry.track === "product";
  const legacy = !entry.track;
  const symptoms: readonly SkinObservation[] =
    product && entry.area ? areaSymptoms[entry.area] : skinObservations;
  const suggestions = products.filter(
    (p) =>
      cosmeticNameKey(p.name).includes(cosmeticNameKey(entry.newProduct)) &&
      p.name !== entry.newProduct,
  );
  const validDate =
    isMatch(entry.date, "yyyy-MM-dd") && entry.date.length === 10;
  const valid =
    validDate &&
    (!product || Boolean(entry.newProduct.trim() && entry.area)) &&
    (entry.observations.length > 0 || !!entry.note.trim());
  const field = {
    style: [
      styles.field,
      {
        color: colors.text,
        borderColor: colors.border,
        backgroundColor: colors.card,
      },
    ],
    keyboardAppearance: colorScheme,
    placeholderTextColor: colors.subtext,
    selectionColor: colors.tint,
  };
  function changeArea(area: ProductArea, newProduct = entry.newProduct) {
    const allowed: readonly SkinObservation[] = areaSymptoms[area];
    set({
      ...entry,
      area,
      newProduct,
      observations: entry.observations.filter(
        (o) => o === "unchanged" || allowed.includes(o),
      ),
    });
  }
  return (
    <Sheet
      title={t(entry.track ? labels[entry.track] : "journal.earlier")}
      close={close}
    >
      <ScrollView
        ref={scroll}
        onLayout={revealInput}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.form}
      >
        <Text color={colors.subtext}>{t("journal.date")}</Text>
        <TextInput
          {...field}
          accessibilityLabel={t("journal.date")}
          value={entry.date}
          maxLength={10}
          placeholder="YYYY-MM-DD"
          onChangeText={(date) => set({ ...entry, date })}
        />
        {!validDate && <Text color={colors.text}>{t("journal.invalid")}</Text>}
        {legacy && (
          <Control
            label={t("journal.period")}
            selected={entry.period}
            onPress={() => set({ ...entry, period: !entry.period })}
          />
        )}
        {(product || legacy) && (
          <>
            <Text color={colors.subtext}>
              {t(product ? "journal.productRequired" : "journal.product")}
            </Text>
            <TextInput
              {...field}
              accessibilityLabel={t(
                product ? "journal.productRequired" : "journal.product",
              )}
              ref={nameInput}
              onLayout={(e) => {
                nameY.current = e.nativeEvent.layout.y;
              }}
              value={entry.newProduct}
              placeholder={t("journal.productRequired")}
              onChangeText={(newProduct) => set({ ...entry, newProduct })}
            />
            {product && (
              <>
                {suggestions.length > 0 && (
                  <>
                    <Text color={colors.subtext}>
                      {t("journal.chooseShelfProduct")}
                    </Text>
                    <ScrollView
                      horizontal
                      keyboardShouldPersistTaps="handled"
                      contentContainerStyle={{ gap: 8 }}
                    >
                      {suggestions.map((p) => (
                        <Control
                          key={p.id}
                          label={[p.brand, p.name].filter(Boolean).join(" · ")}
                          onPress={() =>
                            changeArea(p.area ?? entry.area ?? "face", p.name)
                          }
                        />
                      ))}
                    </ScrollView>
                  </>
                )}
                <Text color={colors.subtext}>{t("area.label")}</Text>
                <View style={styles.wrap}>
                  {productAreas.map((area) => (
                    <Control
                      key={area}
                      selected={area === entry.area}
                      label={t(`area.${area}`)}
                      onPress={() => changeArea(area)}
                    />
                  ))}
                </View>
              </>
            )}
          </>
        )}
        <Text color={colors.subtext}>{t("journal.prompt")}</Text>
        <View style={styles.wrap}>
          {Array.from(
            new Set<SkinObservation>([
              "unchanged",
              ...symptoms,
              ...entry.observations,
            ]),
          ).map((o) => (
            <Control
              key={o}
              selected={entry.observations.includes(o)}
              label={t(`journal.${o}`)}
              onPress={() =>
                set({
                  ...entry,
                  observations: entry.observations.includes(o)
                    ? entry.observations.filter((v) => v !== o)
                    : o === "unchanged"
                      ? ["unchanged"]
                      : [
                          ...entry.observations.filter(
                            (v) => v !== "unchanged",
                          ),
                          o,
                        ],
                })
              }
            />
          ))}
        </View>
        <Control label={t("journal.note")} onPress={() => setNote(!note)}>
          {note ? (
            <ChevronUp color={colors.text} size={18} />
          ) : (
            <ChevronDown color={colors.text} size={18} />
          )}
        </Control>
        {note && (
          <TextInput
            {...field}
            multiline
            style={[field.style, { minHeight: 88 }]}
            accessibilityLabel={t("journal.note")}
            value={entry.note}
            onChangeText={(value) => set({ ...entry, note: value })}
            ref={noteInput}
            onFocus={revealInput}
          />
        )}
      </ScrollView>
      {error && <Text color={colors.text}>{t("journal.failed")}</Text>}
      <Control
        primary
        label={t("common.save")}
        disabled={!valid || pending}
        onPress={() => save(entry)}
      />
    </Sheet>
  );
}

type Panel =
  | { kind: "new" }
  | { kind: "editor"; entry: JournalDraft }
  | { kind: "options" | "confirm"; entry: SkinJournalEntry };
export default function Journal() {
  const tabInset = useFloatingTabInset();
  const { t, formatDate } = useIntl();
  const { colors, showProductTimelines } = useTheme();
  const [panel, setPanel] = useState<Panel>();
  const [filter, setFilter] = useState<JournalHistoryFilter>("all");
  const [category, setCategory] = useState<JournalCategoryFilter>("all");
  const [historyPicker, setHistoryPicker] = useState<
    "category" | "product" | null
  >(null);
  const [productKey, setProductKey] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const key = localDataQueryKeys.skinJournal;
  const client = useQueryClient();
  const journal = useQuery({
    queryKey: key,
    queryFn: readSkinJournal,
    networkMode: "always",
  });
  const list = useRef<FlatList<SkinJournalEntry>>(null);
  const change = useMutation({
    networkMode: "always",
    mutationFn: (action: JournalDraft | string) =>
      typeof action === "string"
        ? deleteSkinJournalEntry(action)
        : saveSkinJournalEntry(action),
    onSuccess: (entries) => {
      client.setQueryData(key, entries);
      setPanel(undefined);
      list.current?.scrollToOffset({ offset: 0 });
    },
  });
  function open(next?: Panel) {
    if (change.isPending) return;
    Keyboard.dismiss();
    change.reset();
    setPanel(next);
  }
  const close = () => open();
  const describe = (e: SkinJournalEntry) => {
    const context = e.track
      ? t(labels[e.track])
      : [
          e.period ? t(labels.period) : "",
          e.newProduct ? t(labels.product) : "",
        ]
          .filter(Boolean)
          .join(" · ") || t("journal.earlier");
    const product = [
      e.newProduct,
      isProductHistoryEntry(e) ? t(`area.${productAreaKey(e.area)}`) : "",
    ]
      .filter(Boolean)
      .join(" · ");
    const symptoms = e.observations.map((o) => t(`journal.${o}`)).join(", ");
    return { context, product, symptoms };
  };
  const query = cosmeticNameKey(search);
  const history = journal.data ?? [];
  const productOptions = recordedProductOptions(history, category);
  const selectedProduct = productOptions.find(
    (option) => option.key === productKey,
  );
  const activeProductKey = selectedProduct?.key ?? null;
  const categoryOptions: JournalCategoryFilter[] = ["all", ...productAreas];
  if (
    category === "unassigned" ||
    history.some((entry) => matchesProductCategory(entry, "unassigned"))
  ) {
    categoryOptions.push("unassigned");
  }
  const categoryLabel = (value: JournalCategoryFilter) =>
    value === "all" ? t("journal.allCategories") : t(`area.${value}`);
  useEffect(() => {
    // Deleting or renaming the last observation must not leave a stale filter.
    if (journal.data && productKey !== null && activeProductKey === null) {
      setProductKey(null);
    }
  }, [journal.data, productKey, activeProductKey]);

  function scrollToLatest() {
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }
  function showHistoryPicker(next: "category" | "product") {
    Keyboard.dismiss();
    setHistoryPicker(next);
  }
  const closeHistoryPicker = () => setHistoryPicker(null);
  function selectCategory(next: JournalCategoryFilter) {
    if (next !== category) {
      setCategory(next);
      setProductKey(null);
      scrollToLatest();
    }
    closeHistoryPicker();
  }
  function selectProduct(next: string | null) {
    setProductKey(next);
    scrollToLatest();
    closeHistoryPicker();
  }
  const entries = history.filter(
    (entry) =>
      matchesJournalHistory(entry, filter, category, activeProductKey) &&
      (!query ||
        cosmeticNameKey(
          [...Object.values(describe(entry)), entry.note, entry.date].join(" "),
        ).includes(query)),
  );
  const timelineVisible = entries.map((entry) =>
    showsJournalTimeline(entry, filter, showProductTimelines),
  );
  return (
    <TabScreenFrame>
      <PageTitleBar title={t("journal.title")} />
      <YStack paddingHorizontal={22} gap={16} paddingBottom={16}>
        <XStack
          testID="journal-search-shell"
          alignItems="center"
          paddingHorizontal={12}
          gap={8}
          borderRadius={24}
          backgroundColor={colors.card}
          borderColor={colors.border + "88"}
          borderWidth={1}
        >
          <Search color={colors.subtext} size={19} />
          <TextInput
            style={{ flex: 1, minHeight: 46, fontSize: 16, color: colors.text }}
            value={search}
            accessibilityLabel={t("journal.search")}
            placeholder={t("journal.search")}
            placeholderTextColor={colors.subtext}
            selectionColor={colors.tint}
            onChangeText={setSearch}
          />
          {!!search && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("common.cancel")}
              style={styles.icon}
              onPress={() => setSearch("")}
            >
              <X size={18} color={colors.text} />
            </Pressable>
          )}
        </XStack>
        <XStack gap={8}>
          {(["all", ...tracks] as const).map((f) => (
            <Control
              key={f}
              wide
              outlinePill
              selected={filter === f}
              label={t(filters[f])}
              onPress={() => {
                setFilter(f);
                scrollToLatest();
              }}
            />
          ))}
        </XStack>
        {filter === "product" && (
          <XStack gap={8}>
            <HistoryFilterButton
              testID="journal-category-filter"
              label={t("area.label")}
              value={categoryLabel(category)}
              onPress={() => showHistoryPicker("category")}
            />
            <HistoryFilterButton
              testID="journal-product-filter"
              label={t("journal.historyProduct")}
              value={selectedProduct?.label ?? t("journal.allProducts")}
              onPress={() => showHistoryPicker("product")}
            />
          </XStack>
        )}
      </YStack>
      <FlatList
        ref={list}
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 28,
          paddingTop: 14,
          paddingBottom: tabInset + 70,
        }}
        keyboardShouldPersistTaps="handled"
        data={entries}
        keyExtractor={(e) => e.id}
        ListEmptyComponent={
          journal.isPending ? null : (
            <Text textAlign="center" marginTop={32} color={colors.subtext}>
              {t(
                journal.isError
                  ? "journal.loadFailed"
                  : query || filter !== "all"
                    ? "journal.noResults"
                    : "journal.empty",
              )}
            </Text>
          )
        }
        renderItem={({ item, index }) => {
          const { context, product, symptoms } = describe(item);
          const parsedDate = parseISO(item.date);
          const date = formatDate(
            parsedDate,
            parsedDate.getFullYear() === new Date().getFullYear()
              ? "shortDayMonth"
              : "productDate",
          );
          const showMarker = timelineVisible[index];
          const previousMarker = index > 0 && timelineVisible[index - 1];
          const nextMarker =
            index < entries.length - 1 && timelineVisible[index + 1];
          return (
            <XStack gap={12}>
              <YStack width={12} alignItems="center">
                {showMarker && (previousMarker || nextMarker) && (
                  <View
                    testID="journal-timeline-line"
                    accessible={false}
                    style={{
                      position: "absolute",
                      top: previousMarker ? 0 : 22,
                      bottom: nextMarker ? 0 : undefined,
                      height: nextMarker ? undefined : 22,
                      width: 1,
                      backgroundColor: colors.border,
                    }}
                  />
                )}
                <View
                  testID="journal-timeline-marker"
                  accessible={false}
                  style={{
                    display: showMarker ? "flex" : "none",
                    marginTop: 16,
                    width: 12,
                    height: 12,
                    borderRadius: 6,
                    borderWidth: 2,
                    borderColor: colors.neutral,
                    backgroundColor:
                      item.track === "product" ||
                      (!item.track && !!item.newProduct && !item.period)
                        ? colors.journalBackground
                        : colors.neutral,
                  }}
                />
              </YStack>
              <YStack flex={1} paddingBottom={32} gap={3}>
                <XStack alignItems="center">
                  <Text
                    flex={1}
                    fontSize={18}
                    fontWeight="600"
                    color={colors.text}
                  >
                    {date}
                  </Text>
                  <Pressable
                    style={styles.icon}
                    accessibilityRole="button"
                    accessibilityLabel={t("journal.menu") + " · " + date}
                    onPress={() => open({ kind: "options", entry: item })}
                  >
                    <MoreHorizontal color={colors.neutral} size={22} />
                  </Pressable>
                </XStack>
                <XStack
                  gap={4}
                  flexWrap="wrap"
                  alignItems="center"
                  marginTop={-8}
                >
                  <Text color={colors.subtext} fontSize={15} lineHeight={21}>
                    {context}
                  </Text>
                  {!!product && (
                    <>
                      <Text color={colors.subtext}>·</Text>
                      <Text
                        color={colors.subtext}
                        fontSize={15}
                        lineHeight={21}
                      >
                        {product}
                      </Text>
                    </>
                  )}
                  {!!symptoms && (
                    <>
                      <Text color={colors.subtext}>·</Text>
                      <Text
                        color={colors.subtext}
                        fontSize={15}
                        lineHeight={21}
                      >
                        {symptoms}
                      </Text>
                    </>
                  )}
                </XStack>
                {!!item.note && (
                  <Text color={colors.subtext} fontSize={15} lineHeight={21}>
                    {item.note}
                  </Text>
                )}
              </YStack>
            </XStack>
          );
        }}
      />
      <View
        pointerEvents="box-none"
        style={[styles.actions, { bottom: tabInset + 12 }]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("journal.newNote")}
          onPress={() => open({ kind: "new" })}
          style={[styles.newNote, { backgroundColor: colors.primary }]}
        >
          <Text
            color={colors.onPrimary}
            fontSize={16}
            fontWeight="600"
            lineHeight={20}
            style={styles.badgeText}
          >
            {t("journal.newNote")}
          </Text>
        </Pressable>
      </View>
      {panel?.kind === "new" && (
        <Sheet title={t("journal.newNote")} close={close}>
          {tracks.map((track) => (
            <Control
              ghost
              key={track}
              label={"+ " + t(labels[track])}
              displayLabel={t(labels[track])}
              leadingIcon={
                <View
                  style={
                    track === "period" ? styles.dropIcon : styles.productIcon
                  }
                >
                  {track === "period" ? (
                    <Droplet size={23} strokeWidth={1.6} color={colors.text} />
                  ) : (
                    <SprayCan size={23} strokeWidth={1.6} color={colors.text} />
                  )}
                </View>
              }
              onPress={() =>
                open({
                  kind: "editor",
                  entry: {
                    date: format(new Date(), "yyyy-MM-dd"),
                    track,
                    area: track === "product" ? "face" : undefined,
                    period: track === "period",
                    newProduct: "",
                    observations: [],
                    note: "",
                  },
                })
              }
            />
          ))}
        </Sheet>
      )}
      {panel?.kind === "editor" && (
        <Editor
          initial={panel.entry}
          close={close}
          save={change.mutate}
          pending={change.isPending}
          error={change.isError}
        />
      )}
      {panel?.kind === "options" && (
        <Sheet title={t("journal.menu")} close={close}>
          <Control
            label={t("journal.edit")}
            onPress={() => open({ kind: "editor", entry: panel.entry })}
          />
          <Control
            label={t("common.delete")}
            onPress={() => open({ kind: "confirm", entry: panel.entry })}
          />
        </Sheet>
      )}
      {panel?.kind === "confirm" && (
        <Sheet
          title={t("journal.delete", { date: panel.entry.date })}
          close={close}
        >
          {change.isError && (
            <Text color={colors.text}>{t("journal.deleteFailed")}</Text>
          )}
          <Control
            primary
            disabled={change.isPending}
            label={t("common.delete")}
            onPress={() => change.mutate(panel.entry.id)}
          />
          <Control label={t("common.cancel")} onPress={close} />
        </Sheet>
      )}
      {historyPicker === "category" && (
        <Sheet title={t("area.label")} close={closeHistoryPicker}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.form}
          >
            {categoryOptions.map((option) => (
              <Control
                key={option}
                label={categoryLabel(option)}
                selected={option === category}
                onPress={() => selectCategory(option)}
              />
            ))}
          </ScrollView>
        </Sheet>
      )}
      {historyPicker === "product" && (
        <Sheet title={t("journal.historyProduct")} close={closeHistoryPicker}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.form}
          >
            <Control
              label={t("journal.allProducts")}
              selected={activeProductKey === null}
              onPress={() => selectProduct(null)}
            />
            {productOptions.map((option) => (
              <Control
                key={option.key}
                label={option.label}
                selected={option.key === activeProductKey}
                onPress={() => selectProduct(option.key)}
              />
            ))}
          </ScrollView>
        </Sheet>
      )}
    </TabScreenFrame>
  );
}
const styles = StyleSheet.create({
  // The strokes sit below center. The spray can also carries weight on its right.
  dropIcon: { transform: [{ translateY: -2 }] },
  productIcon: { transform: [{ translateX: -4 }, { translateY: -2 }] },
  actionLabel: { transform: [{ translateY: -1 }] },
  actions: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 2,
  },
  newNote: {
    minHeight: 44,
    paddingHorizontal: 19,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },
  badgeText:
    Platform.select({
      web: { textBoxTrim: "trim-both", textBoxEdge: "cap alphabetic" } as never,
      android: { includeFontPadding: false },
      ios: {},
    }) ?? {},
  control: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    maxWidth: "100%",
  },
  wide: { flex: 1 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  field: {
    borderWidth: 1,
    borderRadius: 14,
    minHeight: 46,
    padding: 12,
    fontSize: 16,
  },
  form: { gap: 10, paddingBottom: 10 },
  icon: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  sheet: {
    maxHeight: "92%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  sheetContent: {
    flexShrink: 1,
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  sheetHeader: { paddingTop: 10 },
  grabber: {
    alignSelf: "center",
    width: 36,
    height: 4,
    borderRadius: 2,
    opacity: 0.55,
  },
  overlay: { justifyContent: "flex-end" },
  backdrop: { backgroundColor: "rgba(24,12,8,0.15)" },
});
