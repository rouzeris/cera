import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { useEffect, useState } from "react";
import { Alert, AppState, Platform, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, ScrollView, Text, XStack, YStack } from "tamagui";
import { ProductAreaPicker } from "@/components/ProductAreaPicker";
import { useCosmetics } from "@/context/cosmetics";
import {
  cosmeticNameKey as productKey,
  productAreaKey,
  type ProductAreaFilter,
} from "@/utils/product-area";
import { PageTitleBar } from "@/components/PageTitleBar";
import { useIntl } from "@/context/intl";
import { useTheme } from "@/context/theme";
import {
  deleteSkinJournalEntry,
  localDataQueryKeys,
  readSkinJournal,
  saveSkinJournalEntry,
  skinObservations,
  skinJournalEntryKey,
  type SkinJournalEntry,
  type SkinJournalTrack,
  type SkinObservation,
} from "@/utils/local-data";

const dateKey = () => format(new Date(), "yyyy-MM-dd");
const tracks = ["period", "product"] as const;
const trackLabel = {
  period: "journal.trackPeriod",
  product: "journal.trackProduct",
} as const;
const blank = (date: string, track: SkinJournalTrack): SkinJournalEntry => ({
  date,
  track,
  observations: [],
  period: track === "period",
  newProduct: "",
  note: "",
});

function JournalEditor({
  initial,
  busy,
  onSave,
  newEntry,
}: {
  initial: SkinJournalEntry;
  busy: boolean;
  onSave: (entry: SkinJournalEntry) => void;
  newEntry?: () => void;
}) {
  const { t } = useIntl();
  const { colors, colorScheme } = useTheme();
  const [entry, setEntry] = useState(initial);
  const isProduct = entry.track === "product";
  const { products } = useCosmetics();
  const suggestions = isProduct
    ? products
        .filter(
          (p) =>
            productAreaKey(p.area) === productAreaKey(entry.area) &&
            productKey(p.name) !== productKey(entry.newProduct) &&
            productKey(p.name).includes(productKey(entry.newProduct)),
        )
        .slice(0, 6)
    : [];
  const hasObservation =
    entry.observations.length > 0 || Boolean(entry.note.trim());
  const canSave =
    hasObservation && (!isProduct || Boolean(entry.newProduct.trim()));
  const toggleObservation = (observation: SkinObservation) =>
    setEntry((last) => ({
      ...last,
      observations: last.observations.includes(observation)
        ? last.observations.filter((value) => value !== observation)
        : [...last.observations, observation],
    }));
  const fieldStyle = {
    color: colors.text,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    minHeight: 46,
  };

  return (
    <YStack
      gap={12}
      padding={16}
      borderRadius={18}
      backgroundColor={colors.card}
    >
      <Text fontSize={20} fontWeight="bold" color={colors.text}>
        {t("common.today")}
      </Text>
      <Text color={colors.text}>
        {t(isProduct ? "journal.promptProduct" : "journal.promptPeriod")}
      </Text>
      {isProduct && (
        <YStack gap={6}>
          <Text color={colors.text}>{t("journal.productRequired")}</Text>
          <TextInput
            accessibilityLabel={t("journal.productRequired")}
            style={fieldStyle}
            maxLength={120}
            value={entry.newProduct}
            onChangeText={(newProduct) =>
              setEntry((last) => ({ ...last, newProduct }))
            }
          />
          {suggestions.length > 0 && (
            <>
              <Text color={colors.subtext}>
                {t("journal.chooseShelfProduct")}
              </Text>
              <XStack gap={6} flexWrap="wrap">
                {suggestions.map((p) => (
                  <Button
                    key={p.id}
                    size="$3"
                    onPress={() =>
                      setEntry((last) => ({ ...last, newProduct: p.name }))
                    }
                  >
                    {p.name}
                  </Button>
                ))}
              </XStack>
            </>
          )}
          {newEntry && (
            <Button alignSelf="flex-start" onPress={newEntry}>
              {t("journal.newEntry")}
            </Button>
          )}
        </YStack>
      )}
      <XStack gap={8} flexWrap="wrap">
        {skinObservations.map((observation) => {
          const selected = entry.observations.includes(observation);
          return (
            <Button
              key={observation}
              accessibilityState={{ selected }}
              aria-pressed={selected}
              onPress={() => toggleObservation(observation)}
              borderColor={selected ? colors.tint : colors.border}
              borderWidth={1}
              backgroundColor={colors.card}
              color={colors.text}
            >
              {selected ? "✓ " : ""}
              {t(`journal.${observation}`)}
            </Button>
          );
        })}
      </XStack>
      <Text color={colors.text}>{t("journal.note")}</Text>
      <TextInput
        accessibilityLabel={t("journal.note")}
        style={{ ...fieldStyle, minHeight: 70, textAlignVertical: "top" }}
        multiline
        maxLength={400}
        value={entry.note}
        onChangeText={(note) => setEntry((last) => ({ ...last, note }))}
      />
      <Button
        disabled={!canSave || busy}
        backgroundColor={colors.tint}
        color={colorScheme === "dark" ? "#1C1917" : "#FFFFFF"}
        opacity={!canSave || busy ? 0.55 : 1}
        onPress={() => onSave(entry)}
      >
        {t("common.save")}
      </Button>
    </YStack>
  );
}

export default function JournalScreen() {
  const { t, formatDate } = useIntl();
  const { colors, showProductTimelines } = useTheme();
  const queryClient = useQueryClient();
  const [today, setToday] = useState(dateKey);
  const [track, setTrack] = useState<SkinJournalTrack>("period");
  const [showEarlier, setShowEarlier] = useState(false);
  const [selectedArea, setSelectedArea] = useState<ProductAreaFilter>();
  const [editorProduct, setEditorProduct] = useState<string | null>();
  const [editorVersion, setEditorVersion] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);
  useEffect(() => {
    const refresh = () => setToday(dateKey());
    const subscription = AppState.addEventListener("change", refresh);
    const interval = setInterval(refresh, 60_000);
    return () => {
      subscription.remove();
      clearInterval(interval);
    };
  }, []);
  const key = localDataQueryKeys.skinJournal;
  const journal = useQuery({
    queryKey: key,
    queryFn: readSkinJournal,
    networkMode: "always",
  });
  const save = useMutation({
    mutationFn: saveSkinJournalEntry,
    networkMode: "always",
    onSuccess: (entries, entry) => {
      if (entry.track === "product")
        setEditorProduct(skinJournalEntryKey(entry));
      queryClient.setQueryData(key, entries);
    },
  });
  const remove = useMutation({
    mutationFn: (entry: SkinJournalEntry) =>
      deleteSkinJournalEntry(entry.date, entry.track, entry),
    networkMode: "always",
    onSuccess: (entries) => {
      save.reset();
      queryClient.setQueryData(key, entries);
    },
  });
  const productEntries =
    journal.data?.filter((entry) => entry.track === "product") ?? [];
  const hasUnassigned = productEntries.some(
    (entry) => productAreaKey(entry.area) === "unassigned",
  );
  const area = selectedArea ?? (hasUnassigned ? "unassigned" : "face");
  const areaEntries = productEntries.filter(
    (entry) => productAreaKey(entry.area) === area,
  );
  const todayProducts = areaEntries.filter((entry) => entry.date === today);
  const entries =
    track === "product"
      ? areaEntries
      : (journal.data?.filter((entry) => entry.track === "period") ?? []);
  const showTimeline = track === "period" || showProductTimelines;
  const products = new Map<string, string>();
  if (track === "product") {
    for (const entry of entries) {
      const key = productKey(entry.newProduct);
      if (key && !products.has(key)) products.set(key, entry.newProduct);
    }
  }
  const activeProduct =
    products.size > 1 && selectedProduct && products.has(selectedProduct)
      ? selectedProduct
      : null;
  const timeline = activeProduct
    ? entries.filter((entry) => productKey(entry.newProduct) === activeProduct)
    : entries;
  const earlier = journal.data?.filter((entry) => !entry.track) ?? [];
  const busy = save.isPending || remove.isPending;
  const labelDate = (date: string) => formatDate(parseISO(date), "productDate");
  const confirmDelete = (entry: SkinJournalEntry) => {
    const title = t("journal.delete", { date: labelDate(entry.date) });
    const target = entry;
    if (Platform.OS === "web") {
      if (window.confirm(title)) remove.mutate(target);
      return;
    }
    Alert.alert(title, undefined, [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("common.delete"),
        style: "destructive",
        onPress: () => remove.mutate(target),
      },
    ]);
  };
  const historyCard = (entry: SkinJournalEntry) => (
    <YStack
      key={skinJournalEntryKey(entry)}
      padding={16}
      gap={8}
      borderRadius={18}
      backgroundColor={colors.card}
    >
      <Text color={colors.text} fontWeight="bold">
        {labelDate(entry.date)}
      </Text>
      {!!(entry.observations.length || (!entry.track && entry.period)) && (
        <Text color={colors.text}>
          {[
            ...entry.observations.map((observation) =>
              t(`journal.${observation}`),
            ),
            ...(!entry.track && entry.period ? [t("journal.period")] : []),
          ].join(" · ")}
        </Text>
      )}
      {!!entry.newProduct && (
        <Text color={colors.text}>{entry.newProduct}</Text>
      )}
      {!!entry.note && <Text color={colors.subtext}>{entry.note}</Text>}
      <Button
        alignSelf="flex-start"
        accessibilityLabel={t("journal.delete", {
          date: labelDate(entry.date),
        })}
        disabled={busy}
        onPress={() => confirmDelete(entry)}
      >
        {t("common.delete")}
      </Button>
    </YStack>
  );

  return (
    <SafeAreaView
      edges={["top"]}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <PageTitleBar title={t("journal.title")} />
      <ScrollView keyboardShouldPersistTaps="handled">
        <YStack
          maxWidth={640}
          width="100%"
          alignSelf="center"
          padding={20}
          gap={14}
        >
          <Text color={colors.text}>{t("journal.intro")}</Text>
          <Text color={colors.subtext}>{t("journal.privacy")}</Text>
          {journal.isError && (
            <YStack gap={8}>
              <Text role="alert" color={colors.error}>
                {t("journal.loadFailed")}
              </Text>
              <Button onPress={() => void journal.refetch()}>
                {t("error.tryAgain")}
              </Button>
            </YStack>
          )}
          <XStack gap={8} flexWrap="wrap">
            {tracks.map((option) => (
              <Button
                key={option}
                flexGrow={1}
                borderColor={track === option ? colors.tint : colors.border}
                borderWidth={1}
                backgroundColor={colors.card}
                color={colors.text}
                aria-pressed={track === option}
                accessibilityState={{ selected: track === option }}
                disabled={busy}
                onPress={() => {
                  if (option === track) return;
                  save.reset();
                  remove.reset();
                  setTrack(option);
                }}
              >
                {t(trackLabel[option])}
              </Button>
            ))}
          </XStack>
          {track === "product" && (
            <ProductAreaPicker
              value={area}
              showUnassigned={hasUnassigned || area === "unassigned"}
              onChange={(value) => {
                if (busy || value === area) return;
                setSelectedArea(value);
                setSelectedProduct(null);
                setEditorProduct(undefined);
                save.reset();
              }}
            />
          )}
          {track === "product" && todayProducts.length > 1 && (
            <XStack gap={6} flexWrap="wrap">
              {todayProducts.map((entry) => {
                const id = skinJournalEntryKey(entry);
                return (
                  <Button
                    key={id}
                    size="$3"
                    disabled={busy}
                    onPress={() => setEditorProduct(id)}
                  >
                    {entry.newProduct}
                  </Button>
                );
              })}
            </XStack>
          )}
          {journal.isSuccess &&
            tracks.map((option) => {
              const current =
                option === "period"
                  ? journal.data.find(
                      (entry) => entry.date === today && entry.track === option,
                    )
                  : editorProduct === null
                    ? undefined
                    : (todayProducts.find(
                        (entry) => skinJournalEntryKey(entry) === editorProduct,
                      ) ?? todayProducts[0]);
              const initial = current ?? {
                ...blank(today, option),
                ...(option === "product" && area !== "unassigned"
                  ? { area }
                  : {}),
              };
              return (
                <YStack
                  key={option}
                  display={track === option ? "flex" : "none"}
                >
                  <JournalEditor
                    key={JSON.stringify([
                      initial,
                      option === "product" ? editorVersion : 0,
                    ])}
                    initial={initial}
                    newEntry={
                      option === "product" && current && !busy
                        ? () => {
                            setEditorProduct(null);
                            setEditorVersion((version) => version + 1);
                            save.reset();
                          }
                        : undefined
                    }
                    busy={busy}
                    onSave={(entry) => {
                      remove.reset();
                      const date = dateKey();
                      if (date !== today) {
                        setToday(date);
                        return;
                      }
                      save.mutate(entry);
                    }}
                  />
                </YStack>
              );
            })}
          {save.isError && (
            <Text role="alert" color={colors.error}>
              {t("journal.failed")}
            </Text>
          )}
          {remove.isError && (
            <Text role="alert" color={colors.error}>
              {t("journal.deleteFailed")}
            </Text>
          )}
          {save.isSuccess && (
            <Text
              role="status"
              accessibilityLiveRegion="polite"
              color={colors.text}
            >
              {t("journal.saved")}
            </Text>
          )}
          <Text
            role="heading"
            fontSize={20}
            fontWeight="bold"
            color={colors.text}
          >
            {t(
              track === "period"
                ? "journal.timelinePeriod"
                : "journal.timelineProduct",
            )}
          </Text>
          {journal.isSuccess && timeline.length === 0 && (
            <Text color={colors.subtext}>{t("journal.empty")}</Text>
          )}
          {products.size > 1 && (
            <XStack gap={8} flexWrap="wrap">
              {[[null, t("journal.allProducts")] as const, ...products].map(
                ([key, name]) => (
                  <Button
                    key={key === null ? "all" : `product:${key}`}
                    aria-pressed={key === activeProduct}
                    accessibilityState={{ selected: key === activeProduct }}
                    backgroundColor={colors.card}
                    borderColor={
                      key === activeProduct ? colors.tint : colors.border
                    }
                    borderWidth={1}
                    color={colors.text}
                    maxWidth="100%"
                    minHeight={44}
                    height="auto"
                    paddingVertical={8}
                    onPress={() => setSelectedProduct(key)}
                  >
                    {name}
                  </Button>
                ),
              )}
            </XStack>
          )}
          {!showTimeline && timeline.length > 0 && (
            <YStack gap={10}>{timeline.map(historyCard)}</YStack>
          )}
          {showTimeline && timeline.length > 0 && (
            <YStack gap={8} testID="skin-timeline">
              <Text color={colors.subtext}>{t("journal.timelineHint")}</Text>
              <YStack>
                {timeline.map((entry, index) => {
                  const first = index === 0;
                  const last = index === timeline.length - 1;
                  return (
                    <XStack
                      key={skinJournalEntryKey(entry)}
                      testID="skin-timeline-day"
                      gap={8}
                    >
                      <YStack
                        width={16}
                        flexShrink={0}
                        alignItems="center"
                        alignSelf="stretch"
                        pointerEvents="none"
                        aria-hidden
                      >
                        {!(first && last) && (
                          <YStack
                            testID="skin-timeline-line"
                            position="absolute"
                            left={7}
                            width={2}
                            top={first ? 22 : 0}
                            bottom={last ? undefined : 0}
                            height={last ? 22 : undefined}
                            backgroundColor={colors.tint}
                            opacity={0.45}
                          />
                        )}
                        <YStack
                          position="absolute"
                          left={3}
                          top={17}
                          width={10}
                          height={10}
                          borderRadius={5}
                          backgroundColor={colors.tint}
                        />
                      </YStack>
                      <YStack
                        flex={1}
                        minWidth={0}
                        paddingBottom={last ? 0 : 10}
                      >
                        {historyCard(entry)}
                      </YStack>
                    </XStack>
                  );
                })}
              </YStack>
            </YStack>
          )}
          {earlier.length > 0 && (
            <YStack gap={8}>
              <Button
                aria-expanded={showEarlier}
                accessibilityState={{ expanded: showEarlier }}
                onPress={() => setShowEarlier((visible) => !visible)}
              >
                {t("journal.earlier")} ({earlier.length})
              </Button>
              {showEarlier && (
                <>
                  <Text color={colors.subtext}>{t("journal.earlierHint")}</Text>
                  {earlier.map(historyCard)}
                </>
              )}
            </YStack>
          )}
        </YStack>
      </ScrollView>
    </SafeAreaView>
  );
}
