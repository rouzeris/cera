import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { useEffect, useState } from "react";
import { Alert, AppState, Platform, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, ScrollView, Text, XStack, YStack } from "tamagui";
import { PageTitleBar } from "@/components/PageTitleBar";
import { useIntl } from "@/context/intl";
import { useTheme } from "@/context/theme";
import {
  deleteSkinJournalEntry,
  localDataQueryKeys,
  readSkinJournal,
  saveSkinJournalEntry,
  skinObservations,
  type SkinJournalEntry,
  type SkinObservation,
} from "@/utils/local-data";

const dateKey = () => format(new Date(), "yyyy-MM-dd");
const blank = (date: string): SkinJournalEntry => ({
  date,
  observations: [],
  period: false,
  newProduct: "",
  note: "",
});

function JournalEditor({
  initial,
  isNew,
  busy,
  onSave,
}: {
  initial: SkinJournalEntry;
  isNew: boolean;
  busy: boolean;
  onSave: (entry: SkinJournalEntry) => void;
}) {
  const { t } = useIntl();
  const { colors, colorScheme } = useTheme();
  const [entry, setEntry] = useState(initial);
  const hasContent =
    entry.observations.length > 0 ||
    entry.period ||
    Boolean(entry.newProduct.trim() || entry.note.trim());
  const toggleObservation = (observation: SkinObservation) =>
    setEntry((last) => ({
      ...last,
      observations: last.observations.includes(observation)
        ? last.observations.filter((value) => value !== observation)
        : observation === "unchanged"
          ? ["unchanged"]
          : [
              ...last.observations.filter((value) => value !== "unchanged"),
              observation,
            ],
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
      <Text color={colors.text}>{t("journal.prompt")}</Text>
      <XStack gap={8} flexWrap="wrap">
        {skinObservations.map((observation) => {
          const selected = entry.observations.includes(observation);
          const quickSave = observation === "unchanged" && isNew && !hasContent;
          return (
            <Button
              key={observation}
              accessibilityState={quickSave ? undefined : { selected }}
              aria-pressed={quickSave ? undefined : selected}
              disabled={busy}
              onPress={() =>
                quickSave
                  ? onSave({ ...entry, observations: ["unchanged"] })
                  : toggleObservation(observation)
              }
              borderColor={selected ? colors.tint : colors.border}
              borderWidth={1}
              backgroundColor={colors.card}
              color={colors.text}
            >
              {selected ? "✓ " : ""}
              {quickSave
                ? t("journal.quickUnchanged")
                : t(`journal.${observation}`)}
            </Button>
          );
        })}
      </XStack>
      <Button
        alignSelf="flex-start"
        accessibilityState={{ selected: entry.period }}
        aria-pressed={entry.period}
        backgroundColor={colors.card}
        borderWidth={1}
        borderColor={entry.period ? colors.tint : colors.border}
        color={colors.text}
        onPress={() => setEntry((last) => ({ ...last, period: !last.period }))}
      >
        {entry.period ? "✓ " : ""}
        {t("journal.period")}
      </Button>
      <Text color={colors.text}>{t("journal.product")}</Text>
      <TextInput
        accessibilityLabel={t("journal.product")}
        style={fieldStyle}
        maxLength={120}
        value={entry.newProduct}
        onChangeText={(newProduct) =>
          setEntry((last) => ({ ...last, newProduct }))
        }
      />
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
        disabled={!hasContent || busy}
        backgroundColor={colors.tint}
        color={colorScheme === "dark" ? "#1C1917" : "#FFFFFF"}
        opacity={!hasContent || busy ? 0.55 : 1}
        onPress={() => onSave(entry)}
      >
        {t("common.save")}
      </Button>
    </YStack>
  );
}

export default function JournalScreen() {
  const { t, formatDate } = useIntl();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [today, setToday] = useState(dateKey);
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
    onSuccess: (entries) => queryClient.setQueryData(key, entries),
  });
  const remove = useMutation({
    mutationFn: deleteSkinJournalEntry,
    networkMode: "always",
    onSuccess: (entries) => {
      save.reset();
      queryClient.setQueryData(key, entries);
    },
  });
  const current = journal.data?.find((entry) => entry.date === today);
  const labelDate = (date: string) => formatDate(parseISO(date), "productDate");
  const confirmDelete = (date: string) => {
    const title = t("journal.delete", { date: labelDate(date) });
    if (Platform.OS === "web") {
      if (window.confirm(title)) remove.mutate(date);
      return;
    }
    Alert.alert(title, undefined, [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("common.delete"),
        style: "destructive",
        onPress: () => remove.mutate(date),
      },
    ]);
  };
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
          {journal.isSuccess && (
            <JournalEditor
              key={JSON.stringify(current ?? today)}
              initial={current ?? blank(today)}
              isNew={!current}
              busy={save.isPending || remove.isPending}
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
          )}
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
            {t("journal.history")}
          </Text>
          {journal.isSuccess && journal.data.length === 0 && (
            <Text color={colors.subtext}>{t("journal.empty")}</Text>
          )}
          {journal.data?.map((entry) => (
            <YStack
              key={entry.date}
              testID="journal-history-entry"
              padding={16}
              gap={8}
              borderRadius={18}
              backgroundColor={colors.card}
            >
              <Text color={colors.text} fontWeight="bold">
                {labelDate(entry.date)}
              </Text>
              {!!(entry.observations.length || entry.period) && (
                <Text color={colors.text}>
                  {[
                    ...entry.observations.map((observation) =>
                      t(`journal.${observation}`),
                    ),
                    ...(entry.period ? [t("journal.period")] : []),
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
                disabled={remove.isPending || save.isPending}
                onPress={() => confirmDelete(entry.date)}
              >
                {t("common.delete")}
              </Button>
            </YStack>
          ))}
        </YStack>
      </ScrollView>
    </SafeAreaView>
  );
}
