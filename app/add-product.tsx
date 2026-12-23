import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Pressable,
  StyleSheet,
  Text as NativeText,
  TextInput,
  type TextStyle,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Button,
  YStack,
  XStack,
  Text,
  Input,
  ScrollView,
  VisuallyHidden,
} from "tamagui";
import { useTheme } from "@/context/theme";
import { useIntl } from "@/context/intl";
import {
  useCosmetics,
  type Frequency,
  type Product,
} from "@/context/cosmetics";
import { useRoutine, type TimeOfDay } from "@/context/routine";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  X,
  Check,
  Camera,
  Image as ImageIcon,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Infinity as InfinityIcon,
} from "lucide-react-native";
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  addMonths,
  subMonths,
  isSameDay,
  isAfter,
} from "date-fns";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { useCatalogSuggestions } from "@/hooks/use-catalog-suggestions";

import { ProductAreaPicker } from "@/components/ProductAreaPicker";
import type { ProductArea } from "@/utils/product-area";

const WEEKDAY_INDEXES = [0, 1, 2, 3, 4, 5, 6];

const wrappedFieldText = {
  fontSize: 16,
  lineHeight: 22,
  paddingHorizontal: 16,
  paddingVertical: 11,
  includeFontPadding: false,
} satisfies TextStyle;

const webWrap =
  Platform.OS === "web"
    ? ({ whiteSpace: "pre-wrap", overflowWrap: "anywhere" } as TextStyle)
    : undefined;

function WrappedProductField({
  label,
  value,
  placeholder,
  onChangeText,
  inputRef,
}: {
  label: string;
  value: string;
  placeholder: string;
  onChangeText: (value: string) => void;
  inputRef?: React.Ref<TextInput>;
}) {
  const { colors } = useTheme();

  return (
    <View
      testID="cera-focus-shell"
      style={{ borderRadius: 16, backgroundColor: colors.card }}
    >
      {/* Size the box from the full value, including names chosen from the catalog. */}
      <NativeText
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden
        pointerEvents="none"
        style={[wrappedFieldText, webWrap, { opacity: 0 }]}
      >
        {value ? value + "\u200B" : " "}
      </NativeText>
      <TextInput
        ref={inputRef}
        accessibilityLabel={label}
        multiline
        scrollEnabled={false}
        submitBehavior="submit"
        placeholder={placeholder}
        placeholderTextColor={colors.subtext}
        selectionColor={colors.tint}
        value={value}
        onChangeText={(text) => onChangeText(text.replace(/[\r\n]+/g, " "))}
        style={[
          StyleSheet.absoluteFill,
          wrappedFieldText,
          { textAlignVertical: "top", color: colors.text },
        ]}
      />
    </View>
  );
}

export default function AddProductScreen() {
  const { editId } = useLocalSearchParams<{ editId?: string }>();
  const router = useRouter();
  const cosmetics = useCosmetics();
  const { routineConfig, isLoading: isRoutineLoading } = useRoutine();
  const { t } = useIntl();
  const { colors } = useTheme();
  const close = () =>
    router.canGoBack() ? router.back() : router.replace("/shelf");

  if (!editId) return <ProductForm key="new" close={close} />;
  if (cosmetics.isLoading || isRoutineLoading) return null;

  const product = cosmetics.products.find((item) => item.id === editId);
  if (!product) {
    return (
      <YStack flex={1} alignItems="center" justifyContent="center" gap={12}>
        <Text color={colors.text}>{t("edit.notFound")}</Text>
        <Button onPress={close}>{t("a11y.close")}</Button>
      </YStack>
    );
  }
  const initialTimes = (["morning", "evening"] as const).filter((time) =>
    routineConfig[time].includes(product.id),
  );
  return (
    <ProductForm
      key={product.id}
      existing={product}
      initialTimes={initialTimes}
      close={close}
    />
  );
}

function ProductForm({
  existing,
  initialTimes = [],
  close,
}: {
  existing?: Product;
  initialTimes?: TimeOfDay[];
  close: () => void;
}) {
  const { addProduct, isAddingProduct, updateProduct, isUpdatingProduct } =
    useCosmetics();
  const { colors } = useTheme();
  const { t, formatDate } = useIntl();
  const savePending = useRef(false);
  const productNameInput = useRef<TextInput>(null);

  const [area, setArea] = useState<ProductArea | undefined>(existing?.area);
  const [brand, setBrand] = useState(existing?.brand ?? "");
  const [name, setName] = useState(existing?.name ?? "");
  const [pao, setPao] = useState(
    existing ? String(existing.periodAfterOpening ?? "") : "12",
  );
  const [openedAt, setOpenedAt] = useState<Date | undefined>(() =>
    existing
      ? existing.openedAt
        ? new Date(existing.openedAt)
        : undefined
      : new Date(),
  );
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [calendarViewMonth, setCalendarViewMonth] = useState(new Date());
  const [noEndDate, setNoEndDate] = useState(!existing?.endDate);
  const [endDate, setEndDate] = useState<Date | null>(() =>
    existing?.endDate ? new Date(existing.endDate) : null,
  );
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [endCalendarViewMonth, setEndCalendarViewMonth] = useState(new Date());
  const [selectedRoutine, setSelectedRoutine] = useState(initialTimes);
  const [imageUri, setImageUri] = useState<string | null>(
    existing?.image ?? null,
  );
  const [saveError, setSaveError] = useState(false);
  const [suggestionsRequested, setSuggestionsRequested] = useState(false);

  const [freqType, setFreqType] = useState<"daily" | "interval" | "weekly">(
    existing?.frequency?.type ?? "daily",
  );
  const [intervalDays, setIntervalDays] = useState(
    existing?.frequency?.type === "interval"
      ? String(existing.frequency.days)
      : "2",
  );
  const [selectedWeekDays, setSelectedWeekDays] = useState<number[]>(
    existing?.frequency?.type === "weekly" ? existing.frequency.daysOfWeek : [],
  );
  const canSave =
    Boolean(name.trim() && brand.trim()) &&
    !isAddingProduct &&
    !isUpdatingProduct;

  const catalogSuggestions = useCatalogSuggestions(name);
  const showSuggestions =
    suggestionsRequested && catalogSuggestions.status !== "not-queried";
  const { status, suggestions } = catalogSuggestions;
  const catalogMessage =
    status === "complete"
      ? t(
          suggestions.length > 0
            ? "add.catalogMatchesAvailable"
            : "add.noCatalogMatches",
        )
      : status === "error"
        ? t("error.message")
        : t("add.searchingCatalog");

  useEffect(() => {
    if (Platform.OS === "ios" && showSuggestions && status !== "loading") {
      AccessibilityInfo.announceForAccessibilityWithOptions(catalogMessage, {
        queue: true,
      });
    }
  }, [showSuggestions, status, catalogMessage]);

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(calendarViewMonth);
    const monthEnd = endOfMonth(calendarViewMonth);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
    const startPadding = getDay(monthStart);
    return { days, startPadding };
  }, [calendarViewMonth]);

  const endCalendarDays = useMemo(() => {
    const monthStart = startOfMonth(endCalendarViewMonth);
    const monthEnd = endOfMonth(endCalendarViewMonth);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
    const startPadding = getDay(monthStart);
    return { days, startPadding };
  }, [endCalendarViewMonth]);

  const handleNameChange = (text: string) => {
    setName(text);
    setSuggestionsRequested(text.trim().length > 1);
  };

  const selectSuggestion = (
    item: (typeof catalogSuggestions.suggestions)[number],
  ) => {
    setBrand(item.brand);
    setName(item.productName);
    setSuggestionsRequested(false);
    if (Platform.OS === "web") productNameInput.current?.focus();
  };

  const toggleRoutine = (time: TimeOfDay) => {
    if (selectedRoutine.includes(time)) {
      setSelectedRoutine((prev) => prev.filter((t) => t !== time));
    } else {
      setSelectedRoutine((prev) => [...prev, time]);
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  };

  const toggleWeekDay = (dayIndex: number) => {
    if (selectedWeekDays.includes(dayIndex)) {
      setSelectedWeekDays((prev) => prev.filter((d) => d !== dayIndex));
    } else {
      setSelectedWeekDays((prev) => [...prev, dayIndex]);
    }
  };

  const handleSave = () => {
    if (!canSave || savePending.current) return;
    savePending.current = true;
    setSaveError(false);

    let frequency: Frequency = { type: "daily" };

    if (freqType === "interval") {
      frequency = {
        type: "interval",
        days: Math.max(1, parseInt(intervalDays, 10) || 2),
      };
    } else if (freqType === "weekly") {
      frequency = {
        type: "weekly",
        daysOfWeek: selectedWeekDays.length > 0 ? selectedWeekDays : [1, 3, 5],
      };
    }

    const product = {
      area,
      brand: brand.trim(),
      name: name.trim(),
      openedAt: openedAt?.toISOString(),
      periodAfterOpening: parseInt(pao, 10) || (existing ? undefined : 12),
      frequency:
        existing && !existing.frequency && freqType === "daily"
          ? undefined
          : frequency,
      endDate: noEndDate ? undefined : endDate?.toISOString(),
    };

    const callbacks = {
      onSuccess: close,
      onError: () => {
        savePending.current = false;
        setSaveError(true);
      },
    };
    if (existing) {
      const routineChanged =
        selectedRoutine.length !== initialTimes.length ||
        selectedRoutine.some((time) => !initialTimes.includes(time));
      updateProduct(
        {
          id: existing.id,
          product,
          replacementImageUri:
            imageUri !== existing.image ? (imageUri ?? undefined) : undefined,
          times: routineChanged ? selectedRoutine : undefined,
        },
        callbacks,
      );
      return;
    }
    addProduct(
      { product, imageUri: imageUri ?? undefined, times: selectedRoutine },
      callbacks,
    );
  };

  const insets = useSafeAreaInsets();

  const renderCalendarGrid = (
    days: Date[],
    startPadding: number,
    selectedDate: Date | undefined,
    onSelectDate: (date: Date) => void,
    minDate?: Date,
  ) => {
    const rows: React.ReactNode[] = [];

    rows.push(
      <XStack key="header" justifyContent="space-between" marginBottom={8}>
        {WEEKDAY_INDEXES.map((dayIndex) => (
          <YStack
            key={dayIndex}
            width={44}
            height={28}
            justifyContent="center"
            alignItems="center"
          >
            <Text fontSize={12} fontWeight="600" color={colors.subtext}>
              {formatDate(new Date(2020, 5, 7 + dayIndex), "weekdayShort")}
            </Text>
          </YStack>
        ))}
      </XStack>,
    );

    const cells: React.ReactNode[] = [];
    for (let i = 0; i < startPadding; i++) {
      cells.push(
        <YStack key={`pad-${i}`} width={44} height={38} role="none" />,
      );
    }

    days.forEach((day) => {
      const isSelected = selectedDate ? isSameDay(day, selectedDate) : false;
      const isToday = isSameDay(day, new Date());
      const isDisabled = minDate ? isAfter(minDate, day) : false;

      cells.push(
        <YStack
          key={day.toISOString()}
          width={44}
          height={38}
          borderRadius={19}
          justifyContent="center"
          alignItems="center"
          backgroundColor={isSelected ? colors.tint : "transparent"}
          borderWidth={isToday && !isSelected ? 1 : 0}
          borderColor={colors.tint}
          opacity={isDisabled ? 0.3 : 1}
          onPress={() => !isDisabled && onSelectDate(day)}
          role="tab"
          aria-label={formatDate(day, "longDayMonth")}
          aria-selected={isSelected}
          aria-disabled={isDisabled}
        >
          <Text
            fontSize={14}
            fontWeight={isSelected || isToday ? "600" : "400"}
            color={
              isSelected ? colors.onTint : isToday ? colors.tint : colors.text
            }
          >
            {day.getDate()}
          </Text>
        </YStack>,
      );
    });

    const totalCells = cells.length;
    const remainingCells = (7 - (totalCells % 7)) % 7;
    for (let i = 0; i < remainingCells; i++) {
      cells.push(
        <YStack key={`end-pad-${i}`} width={44} height={38} role="none" />,
      );
    }

    for (let i = 0; i < cells.length; i += 7) {
      rows.push(
        <XStack
          key={`row-${i}`}
          justifyContent="space-between"
          marginBottom={4}
          role="none"
        >
          {cells.slice(i, i + 7)}
        </XStack>,
      );
    }

    return <YStack role="tablist">{rows}</YStack>;
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <XStack
          alignItems="center"
          justifyContent="space-between"
          paddingHorizontal={20}
          paddingTop={Math.max(insets.top, 12) + 8}
          paddingBottom={15}
          borderBottomWidth={1}
          borderBottomColor={colors.border}
        >
          <YStack
            padding={8}
            marginLeft={-8}
            onPress={close}
            role="button"
            aria-label={t("a11y.close")}
            hitSlop={8}
          >
            <X size={24} color={colors.text} />
          </YStack>
          <Text fontSize={18} fontWeight="600" color={colors.text}>
            {t(existing ? "edit.title" : "add.title")}
          </Text>
          <YStack
            paddingHorizontal={16}
            paddingVertical={8}
            borderRadius={20}
            backgroundColor={canSave ? colors.tint : colors.border}
            opacity={canSave ? 1 : 0.7}
            onPress={handleSave}
            disabled={!canSave}
          >
            <Text
              fontWeight="600"
              fontSize={14}
              color={canSave ? colors.onTint : colors.subtext}
            >
              {t("common.save")}
            </Text>
          </YStack>
        </XStack>

        <ScrollView contentContainerStyle={{ padding: 20 }}>
          {saveError && (
            <Text role="alert" marginBottom={12} color={colors.error}>
              {t("error.message")}
            </Text>
          )}
          <YStack alignItems="center" marginBottom={8}>
            <YStack
              width={120}
              height={120}
              borderRadius={40}
              justifyContent="center"
              alignItems="center"
              backgroundColor={colors.card}
              shadowColor="#000"
              shadowOffset={{ width: 0, height: 4 }}
              shadowOpacity={0.1}
              shadowRadius={8}
              elevation={3}
              position="relative"
              onPress={pickImage}
            >
              {imageUri ? (
                <Image
                  source={{ uri: imageUri }}
                  style={{ width: "100%", height: "100%", borderRadius: 40 }}
                  contentFit="cover"
                />
              ) : (
                <YStack alignItems="center">
                  <Camera size={32} color={colors.tabIconDefault} />
                  <Text fontSize={12} fontWeight="500" color={colors.subtext}>
                    {t("add.addPhoto")}
                  </Text>
                </YStack>
              )}
              {imageUri && (
                <YStack
                  position="absolute"
                  bottom={0}
                  right={0}
                  padding={6}
                  borderRadius={12}
                  borderWidth={2}
                  backgroundColor={colors.tint}
                  borderColor={colors.background}
                >
                  <ImageIcon size={12} color={colors.onTint} />
                </YStack>
              )}
            </YStack>
          </YStack>

          <YStack zIndex={20}>
            <Text
              fontSize={14}
              fontWeight="500"
              marginLeft={4}
              marginBottom={6}
              color={colors.subtext}
            >
              {t("add.productName")}
            </Text>
            <WrappedProductField
              label={t("add.productName")}
              inputRef={productNameInput}
              placeholder={t("add.productNamePlaceholder")}
              value={name}
              onChangeText={handleNameChange}
            />
            <VisuallyHidden
              role="status"
              aria-live="polite"
              aria-atomic
              accessibilityLiveRegion="polite"
            >
              {showSuggestions ? catalogMessage : ""}
            </VisuallyHidden>
            {showSuggestions && (
              <YStack
                role="group"
                aria-label={t("add.catalogSuggestions")}
                position="absolute"
                top="100%"
                left={0}
                right={0}
                borderRadius={16}
                marginTop={4}
                padding={8}
                zIndex={100}
                backgroundColor={colors.card}
                shadowColor="#000"
                shadowOffset={{ width: 0, height: 4 }}
                shadowOpacity={0.1}
                shadowRadius={12}
                elevation={8}
              >
                {suggestions.length > 0 ? (
                  suggestions.slice(0, 5).map((item) => (
                    <Button
                      key={item.id}
                      unstyled
                      alignItems="flex-start"
                      backgroundColor="transparent"
                      borderWidth={0}
                      cursor="pointer"
                      focusVisibleStyle={{
                        outlineColor: colors.tint,
                        outlineStyle: "solid",
                        outlineWidth: 2,
                      }}
                      paddingVertical={12}
                      paddingHorizontal={12}
                      borderBottomWidth={1}
                      borderBottomColor={colors.border}
                      aria-label={`${item.brand} ${item.productName}`}
                      onPress={() => selectSuggestion(item)}
                    >
                      <Text fontSize={14} color={colors.text}>
                        <Text fontWeight="600">{item.brand}</Text>{" "}
                        {item.productName}
                      </Text>
                    </Button>
                  ))
                ) : (
                  <Text
                    aria-hidden
                    padding={12}
                    fontSize={14}
                    color={colors.subtext}
                  >
                    {catalogMessage}
                  </Text>
                )}
              </YStack>
            )}
          </YStack>

          <YStack zIndex={10} marginTop={14}>
            <Text
              fontSize={14}
              fontWeight="500"
              marginLeft={4}
              marginBottom={6}
              color={colors.subtext}
            >
              {t("add.brand")}
            </Text>
            <WrappedProductField
              label={t("add.brand")}
              placeholder={t("add.brandPlaceholder")}
              value={brand}
              onChangeText={setBrand}
            />
          </YStack>

          <ProductAreaPicker
            value={area}
            onChange={(value) =>
              setArea(value === "unassigned" ? undefined : value)
            }
          />

          <XStack zIndex={0} marginTop={14} gap={10}>
            <YStack flex={1} minWidth={0}>
              <Text
                fontSize={14}
                fontWeight="500"
                marginLeft={4}
                marginBottom={6}
                color={colors.subtext}
              >
                {t("add.startDate")}
              </Text>
              <XStack
                testID="product-start-date"
                borderRadius={16}
                minHeight={54}
                paddingHorizontal={16}
                paddingVertical={10}
                alignItems="center"
                backgroundColor={colors.card}
                onPress={() => {
                  setCalendarViewMonth(openedAt ?? new Date());
                  setShowDatePicker(true);
                }}
              >
                <Text fontSize={15} fontWeight="500" color={colors.text}>
                  {openedAt
                    ? formatDate(openedAt, "productDate")
                    : t("add.selectDate")}
                </Text>
              </XStack>
            </YStack>

            <YStack width={112} flexShrink={0}>
              <Text
                fontSize={14}
                fontWeight="500"
                marginLeft={4}
                marginBottom={6}
                color={colors.subtext}
              >
                {t("add.paoMonths")}
              </Text>
              <XStack
                testID="product-pao"
                borderRadius={16}
                paddingHorizontal={12}
                alignItems="center"
                height={54}
                backgroundColor={colors.card}
              >
                <RotateCcw
                  size={16}
                  color={colors.subtext}
                  style={{ marginRight: 8 }}
                />
                <Input
                  flex={1}
                  minWidth={0}
                  paddingHorizontal={0}
                  fontSize={16}
                  height="100%"
                  backgroundColor="transparent"
                  borderWidth={0}
                  focusStyle={{
                    borderColor: colors.tint,
                    outlineColor: colors.tint,
                    outlineStyle: "none",
                    outlineWidth: 0,
                  }}
                  selectionColor={colors.tint}
                  color={colors.text}
                  placeholder="12"
                  value={pao}
                  onChangeText={setPao}
                  keyboardType="numeric"
                  placeholderTextColor={colors.subtext}
                />
              </XStack>
            </YStack>
          </XStack>

          <YStack zIndex={0} marginTop={14}>
            <Text
              fontSize={14}
              fontWeight="500"
              marginLeft={4}
              marginBottom={6}
              color={colors.subtext}
            >
              {t("add.endDate")}
            </Text>
            <XStack alignItems="center" gap={10}>
              <XStack
                flex={1}
                borderRadius={16}
                padding={16}
                alignItems="center"
                justifyContent="space-between"
                backgroundColor={colors.card}
                opacity={noEndDate ? 0.5 : 1}
                onPress={() => {
                  if (!noEndDate) {
                    setEndCalendarViewMonth(endDate || new Date());
                    setShowEndDatePicker(true);
                  }
                }}
              >
                <Text
                  fontSize={15}
                  fontWeight="500"
                  color={noEndDate ? colors.subtext : colors.text}
                >
                  {noEndDate
                    ? t("add.noEndDate")
                    : endDate
                      ? formatDate(endDate, "productDate")
                      : t("add.selectDate")}
                </Text>
              </XStack>
              <XStack
                borderRadius={16}
                padding={14}
                alignItems="center"
                gap={8}
                backgroundColor={noEndDate ? colors.tint : colors.card}
                onPress={() => {
                  setNoEndDate(!noEndDate);
                  if (noEndDate) {
                    setEndDate(null);
                  }
                }}
              >
                <InfinityIcon
                  size={18}
                  color={noEndDate ? colors.onTint : colors.subtext}
                />
                <Text
                  fontSize={13}
                  fontWeight="600"
                  color={noEndDate ? colors.onTint : colors.subtext}
                >
                  {t("add.indefinite")}
                </Text>
              </XStack>
            </XStack>
          </YStack>

          <YStack marginTop={8}>
            <Text fontSize={16} fontWeight="600" color={colors.text}>
              {t("add.frequency")}
            </Text>

            <XStack
              borderRadius={16}
              padding={4}
              marginBottom={8}
              backgroundColor={colors.border}
            >
              <YStack
                flex={1}
                paddingVertical={10}
                alignItems="center"
                borderRadius={12}
                backgroundColor={
                  freqType === "daily" ? colors.card : "transparent"
                }
                onPress={() => setFreqType("daily")}
              >
                <Text
                  fontSize={13}
                  color={freqType === "daily" ? colors.text : colors.subtext}
                  fontWeight={freqType === "daily" ? "600" : "500"}
                >
                  {t("add.daily")}
                </Text>
              </YStack>
              <YStack
                flex={1}
                paddingVertical={10}
                alignItems="center"
                borderRadius={12}
                backgroundColor={
                  freqType === "weekly" ? colors.card : "transparent"
                }
                onPress={() => setFreqType("weekly")}
              >
                <Text
                  fontSize={13}
                  color={freqType === "weekly" ? colors.text : colors.subtext}
                  fontWeight={freqType === "weekly" ? "600" : "500"}
                >
                  {t("add.specificDays")}
                </Text>
              </YStack>
              <YStack
                flex={1}
                paddingVertical={10}
                alignItems="center"
                borderRadius={12}
                backgroundColor={
                  freqType === "interval" ? colors.card : "transparent"
                }
                onPress={() => setFreqType("interval")}
              >
                <Text
                  fontSize={13}
                  color={freqType === "interval" ? colors.text : colors.subtext}
                  fontWeight={freqType === "interval" ? "600" : "500"}
                >
                  {t("add.interval")}
                </Text>
              </YStack>
            </XStack>

            {freqType === "interval" && (
              <XStack
                alignItems="center"
                justifyContent="center"
                paddingVertical={8}
              >
                <Text fontSize={16} color={colors.text}>
                  {t("add.repeatEvery")}
                </Text>
                <Input
                  width={60}
                  height={44}
                  borderRadius={12}
                  fontSize={18}
                  fontWeight="600"
                  textAlign="center"
                  marginHorizontal={8}
                  backgroundColor={colors.card}
                  color={colors.tint}
                  borderWidth={0}
                  focusStyle={{
                    borderColor: colors.tint,
                    outlineColor: colors.tint,
                  }}
                  selectionColor={colors.tint}
                  value={intervalDays}
                  onChangeText={setIntervalDays}
                  keyboardType="numeric"
                />
                <Text fontSize={16} color={colors.text}>
                  {t("common.days")}
                </Text>
              </XStack>
            )}

            {freqType === "weekly" && (
              <XStack justifyContent="space-between" paddingVertical={8}>
                {WEEKDAY_INDEXES.map((dayIndex) => (
                  <YStack
                    key={dayIndex}
                    width={36}
                    height={36}
                    borderRadius={18}
                    justifyContent="center"
                    alignItems="center"
                    borderWidth={1}
                    borderColor="transparent"
                    backgroundColor={
                      selectedWeekDays.includes(dayIndex)
                        ? colors.tint
                        : colors.card
                    }
                    onPress={() => toggleWeekDay(dayIndex)}
                  >
                    <Text
                      fontSize={12}
                      fontWeight="600"
                      color={
                        selectedWeekDays.includes(dayIndex)
                          ? colors.onTint
                          : colors.subtext
                      }
                    >
                      {formatDate(
                        new Date(2020, 5, 7 + dayIndex),
                        "weekdayShort",
                      )}
                    </Text>
                  </YStack>
                ))}
              </XStack>
            )}
          </YStack>

          <YStack marginTop={8}>
            <Text fontSize={16} fontWeight="600" color={colors.text}>
              {t("add.routineTime")}
            </Text>
            <XStack gap={12}>
              <XStack
                flex={1}
                alignItems="center"
                justifyContent="center"
                paddingVertical={14}
                borderRadius={16}
                borderWidth={1}
                borderColor="transparent"
                backgroundColor={
                  selectedRoutine.includes("morning")
                    ? colors.tint
                    : colors.card
                }
                onPress={() => toggleRoutine("morning")}
              >
                <Text
                  fontSize={15}
                  fontWeight="500"
                  color={
                    selectedRoutine.includes("morning")
                      ? colors.onTint
                      : colors.text
                  }
                >
                  {t("time.morning")}
                </Text>
                {selectedRoutine.includes("morning") && (
                  <Check
                    size={16}
                    color={colors.onTint}
                    style={{ marginLeft: 8 }}
                  />
                )}
              </XStack>

              <XStack
                flex={1}
                alignItems="center"
                justifyContent="center"
                paddingVertical={14}
                borderRadius={16}
                borderWidth={1}
                borderColor="transparent"
                backgroundColor={
                  selectedRoutine.includes("evening")
                    ? colors.tint
                    : colors.card
                }
                onPress={() => toggleRoutine("evening")}
              >
                <Text
                  fontSize={15}
                  fontWeight="500"
                  color={
                    selectedRoutine.includes("evening")
                      ? colors.onTint
                      : colors.text
                  }
                >
                  {t("time.evening")}
                </Text>
                {selectedRoutine.includes("evening") && (
                  <Check
                    size={16}
                    color={colors.onTint}
                    style={{ marginLeft: 8 }}
                  />
                )}
              </XStack>
            </XStack>
          </YStack>

          <YStack height={40} />
        </ScrollView>

        <Modal visible={showDatePicker} transparent animationType="fade">
          <Pressable
            style={{
              flex: 1,
              backgroundColor: "rgba(0,0,0,0.5)",
              justifyContent: "flex-end",
            }}
            onPress={() => {}}
          >
            <Pressable onPress={() => {}}>
              <YStack
                backgroundColor={colors.background}
                borderTopLeftRadius={28}
                borderTopRightRadius={28}
                padding={20}
                paddingBottom={Math.max(insets.bottom, 20)}
                shadowColor="#000"
                shadowOffset={{ width: 0, height: -4 }}
                shadowOpacity={0.1}
                shadowRadius={16}
                elevation={10}
              >
                <XStack
                  alignItems="center"
                  justifyContent="space-between"
                  marginBottom={20}
                >
                  <Text fontSize={18} fontWeight="700" color={colors.text}>
                    {t("add.startDate")}
                  </Text>
                  <YStack
                    paddingHorizontal={16}
                    paddingVertical={8}
                    borderRadius={20}
                    backgroundColor={colors.tint}
                    onPress={() => setShowDatePicker(false)}
                  >
                    <Text fontSize={14} fontWeight="600" color={colors.onTint}>
                      {t("common.done")}
                    </Text>
                  </YStack>
                </XStack>

                <XStack
                  alignItems="center"
                  justifyContent="space-between"
                  marginBottom={16}
                >
                  <YStack
                    padding={8}
                    borderRadius={12}
                    backgroundColor={colors.card}
                    onPress={() =>
                      setCalendarViewMonth(subMonths(calendarViewMonth, 1))
                    }
                    role="button"
                    aria-label={t("a11y.previousMonth")}
                    hitSlop={8}
                  >
                    <ChevronLeft size={20} color={colors.text} />
                  </YStack>
                  <Text fontSize={16} fontWeight="600" color={colors.text}>
                    {formatDate(calendarViewMonth, "monthYear")}
                  </Text>
                  <YStack
                    padding={8}
                    borderRadius={12}
                    backgroundColor={colors.card}
                    onPress={() =>
                      setCalendarViewMonth(addMonths(calendarViewMonth, 1))
                    }
                    role="button"
                    aria-label={t("a11y.nextMonth")}
                    hitSlop={8}
                  >
                    <ChevronRight size={20} color={colors.text} />
                  </YStack>
                </XStack>

                {renderCalendarGrid(
                  calendarDays.days,
                  calendarDays.startPadding,
                  openedAt,
                  (day) => setOpenedAt(day),
                )}

                <XStack justifyContent="center" marginTop={12}>
                  <YStack
                    paddingHorizontal={20}
                    paddingVertical={10}
                    borderRadius={16}
                    backgroundColor={colors.card}
                    onPress={() => {
                      setOpenedAt(new Date());
                      setCalendarViewMonth(new Date());
                    }}
                  >
                    <Text fontSize={13} fontWeight="600" color={colors.tint}>
                      {t("common.today")}
                    </Text>
                  </YStack>
                </XStack>
              </YStack>
            </Pressable>
          </Pressable>
        </Modal>

        <Modal visible={showEndDatePicker} transparent animationType="fade">
          <Pressable
            style={{
              flex: 1,
              backgroundColor: "rgba(0,0,0,0.5)",
              justifyContent: "flex-end",
            }}
            onPress={() => {}}
          >
            <Pressable onPress={() => {}}>
              <YStack
                backgroundColor={colors.background}
                borderTopLeftRadius={28}
                borderTopRightRadius={28}
                padding={20}
                paddingBottom={Math.max(insets.bottom, 20)}
                shadowColor="#000"
                shadowOffset={{ width: 0, height: -4 }}
                shadowOpacity={0.1}
                shadowRadius={16}
                elevation={10}
              >
                <XStack
                  alignItems="center"
                  justifyContent="space-between"
                  marginBottom={20}
                >
                  <Text fontSize={18} fontWeight="700" color={colors.text}>
                    {t("add.endDate")}
                  </Text>
                  <YStack
                    paddingHorizontal={16}
                    paddingVertical={8}
                    borderRadius={20}
                    backgroundColor={colors.tint}
                    onPress={() => setShowEndDatePicker(false)}
                  >
                    <Text fontSize={14} fontWeight="600" color={colors.onTint}>
                      {t("common.done")}
                    </Text>
                  </YStack>
                </XStack>

                <XStack
                  alignItems="center"
                  justifyContent="space-between"
                  marginBottom={16}
                >
                  <YStack
                    padding={8}
                    borderRadius={12}
                    backgroundColor={colors.card}
                    onPress={() =>
                      setEndCalendarViewMonth(
                        subMonths(endCalendarViewMonth, 1),
                      )
                    }
                    role="button"
                    aria-label={t("a11y.previousMonth")}
                    hitSlop={8}
                  >
                    <ChevronLeft size={20} color={colors.text} />
                  </YStack>
                  <Text fontSize={16} fontWeight="600" color={colors.text}>
                    {formatDate(endCalendarViewMonth, "monthYear")}
                  </Text>
                  <YStack
                    padding={8}
                    borderRadius={12}
                    backgroundColor={colors.card}
                    onPress={() =>
                      setEndCalendarViewMonth(
                        addMonths(endCalendarViewMonth, 1),
                      )
                    }
                    role="button"
                    aria-label={t("a11y.nextMonth")}
                    hitSlop={8}
                  >
                    <ChevronRight size={20} color={colors.text} />
                  </YStack>
                </XStack>

                {renderCalendarGrid(
                  endCalendarDays.days,
                  endCalendarDays.startPadding,
                  endDate || new Date(),
                  (day) => setEndDate(day),
                  openedAt,
                )}
              </YStack>
            </Pressable>
          </Pressable>
        </Modal>
      </KeyboardAvoidingView>
    </View>
  );
}
