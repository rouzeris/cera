import React, { useState, useMemo, useCallback } from "react";
import { Pressable } from "react-native";
import { YStack, XStack, Text, ScrollView } from "tamagui";
import {
  format,
  addDays,
  isSameDay,
  differenceInDays,
  startOfDay,
  isBefore,
  isAfter,
} from "date-fns";
import {
  Check,
  Sun,
  Moon,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
} from "lucide-react-native";
import { useRouter, useFocusEffect } from "expo-router";

import { useRoutine, TimeOfDay } from "@/context/routine";
import { useCosmetics } from "@/context/cosmetics";
import { useTheme } from "@/context/theme";
import { useIntl } from "@/context/intl";
import { PageTitleBar } from "@/components/PageTitleBar";
import {
  TabScreenFrame,
  useFloatingTabInset,
} from "@/components/TabScreenFrame";
import { ProductThumbnail } from "@/components/ProductThumbnail";

export default function RoutineScreen() {
  const tabInset = useFloatingTabInset();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [today, setToday] = useState(() => startOfDay(new Date()));
  const { routineConfig, routineHistory, toggleCompletion } = useRoutine();
  const { products } = useCosmetics();
  const { colors } = useTheme();
  const { t, formatDate } = useIntl();
  const router = useRouter();

  useFocusEffect(
    useCallback(() => {
      const now = startOfDay(new Date());
      setToday((prev) => (isSameDay(prev, now) ? prev : now));
    }, []),
  );

  // A seven-day window follows the selected date. Arrows retain access to
  // earlier and later dates without squeezing the day controls.
  const calendarDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(selectedDate, i - 3)),
    [selectedDate],
  );

  const getProductDetails = (id: string) => products.find((p) => p.id === id);

  const getVisibleProducts = (productIds: string[]) => {
    return productIds.filter((id) => {
      const product = getProductDetails(id);
      if (!product) return false;

      const selectedDay = startOfDay(selectedDate);
      const startDate = product.openedAt
        ? startOfDay(new Date(product.openedAt))
        : null;
      const endDate = product.endDate
        ? startOfDay(new Date(product.endDate))
        : null;
      if (startDate && isBefore(selectedDay, startDate)) return false;
      if (endDate && isAfter(selectedDay, endDate)) return false;

      if (!product.frequency || product.frequency.type === "daily") return true;

      if (product.frequency.type === "weekly") {
        const currentDay = selectedDate.getDay();
        return product.frequency.daysOfWeek.includes(currentDay);
      }

      if (product.frequency.type === "interval") {
        const intervalStart = startDate ?? startOfDay(new Date());
        const diff = differenceInDays(selectedDay, intervalStart);

        if (diff < 0) return false;

        return diff % product.frequency.days === 0;
      }

      return true;
    });
  };

  const isCompleted = (productId: string, timeOfDay: TimeOfDay) => {
    const dateKey = format(selectedDate, "yyyy-MM-dd");
    const dayHistory = routineHistory[dateKey];
    return dayHistory?.[timeOfDay]?.includes(productId) ?? false;
  };

  const handleToggle = (productId: string, timeOfDay: TimeOfDay) => {
    toggleCompletion({
      date: format(selectedDate, "yyyy-MM-dd"),
      timeOfDay,
      productId,
    });
  };

  const renderRoutineSection = (
    title: string,
    icon: React.ReactNode,
    productIds: string[],
    timeOfDay: TimeOfDay,
  ) => {
    const visibleProductIds = getVisibleProducts(productIds);
    if (visibleProductIds.length === 0) return null;

    return (
      <YStack marginBottom={36}>
        <XStack alignItems="center" minHeight={24} marginBottom={16}>
          <YStack marginRight={8}>{icon}</YStack>
          <Text fontSize={17} fontWeight="600" color={colors.text}>
            {title}
          </Text>
        </XStack>
        <YStack>
          {visibleProductIds.map((id, index) => {
            const product = getProductDetails(id);
            if (!product) return null;
            const completed = isCompleted(id, timeOfDay);
            const isLast = index === visibleProductIds.length - 1;

            return (
              <YStack key={id} marginBottom={isLast ? 0 : 12}>
                <XStack
                  borderRadius={16}
                  paddingRight={4}
                  paddingVertical={8}
                  gap={16}
                  alignItems="center"
                  justifyContent="space-between"
                  pressStyle={{ opacity: 0.7 }}
                  onPress={() => handleToggle(id, timeOfDay)}
                  role="checkbox"
                  aria-checked={completed}
                  aria-label={`${product.brand} ${product.name}`}
                >
                  <ProductThumbnail
                    image={product.image}
                    area={product.area}
                    size={42}
                  />
                  <YStack flex={1}>
                    <Text fontSize={16} fontWeight="500" color={colors.text}>
                      {product.name}
                    </Text>
                    {!!product.brand && (
                      <Text fontSize={11} color={colors.subtext} marginTop={2}>
                        {product.brand}
                      </Text>
                    )}
                  </YStack>
                  <YStack
                    width={28}
                    height={28}
                    borderRadius={14}
                    borderWidth={1.5}
                    justifyContent="center"
                    alignItems="center"
                    borderColor={completed ? colors.primary : colors.border}
                    backgroundColor={completed ? colors.primary : "transparent"}
                  >
                    {completed && (
                      <Check
                        size={14}
                        color={colors.onPrimary}
                        strokeWidth={3}
                      />
                    )}
                  </YStack>
                </XStack>
              </YStack>
            );
          })}
        </YStack>
      </YStack>
    );
  };

  const isEmpty =
    routineConfig.morning.length === 0 && routineConfig.evening.length === 0;

  return (
    <TabScreenFrame>
      <PageTitleBar
        title={t("routine.title")}
        rightElement={
          <YStack
            width={40}
            height={40}
            borderRadius={20}
            justifyContent="center"
            alignItems="center"
            backgroundColor="transparent"
            onPress={() => router.push("/calendar")}
            role="button"
            aria-label={t("a11y.openCalendar")}
            hitSlop={8}
          >
            <CalendarDays size={25} color={colors.text} />
          </YStack>
        }
      />

      <YStack paddingHorizontal={22} marginBottom={16} gap={8}>
        <XStack justifyContent="center" alignItems="center" gap={12}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("a11y.previousDay")}
            onPress={() => setSelectedDate((date) => addDays(date, -1))}
            style={{
              width: 44,
              height: 44,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ChevronLeft size={22} color={colors.text} />
          </Pressable>
          <Text fontSize={18} fontWeight="600" color={colors.text}>
            {formatDate(
              selectedDate,
              selectedDate.getFullYear() === today.getFullYear()
                ? "shortDayMonth"
                : "productDate",
            )}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("a11y.nextDay")}
            onPress={() => setSelectedDate((date) => addDays(date, 1))}
            style={{
              width: 44,
              height: 44,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ChevronRight size={22} color={colors.text} />
          </Pressable>
        </XStack>
        <XStack role="tablist" justifyContent="space-between">
          {calendarDays.map((date) => {
            const isSelected = isSameDay(date, selectedDate);
            const isToday = isSameDay(date, today);

            return (
              <YStack
                key={format(date, "yyyy-MM-dd")}
                flex={1}
                minWidth={0}
                minHeight={58}
                justifyContent="center"
                alignItems="center"
                gap={4}
                onPress={() => setSelectedDate(date)}
                role="tab"
                aria-label={formatDate(date, "longDayMonth")}
                aria-selected={isSelected}
              >
                <Text
                  fontSize={13}
                  fontWeight={isSelected ? "600" : "400"}
                  color={isSelected ? colors.tint : colors.subtext}
                >
                  {formatDate(date, "weekdayShort")}
                </Text>
                <YStack
                  width={38}
                  height={34}
                  maxWidth="100%"
                  justifyContent="center"
                  alignItems="center"
                  borderRadius={17}
                  borderWidth={isSelected ? 1 : 0}
                  borderColor={colors.tint}
                  backgroundColor={isSelected ? colors.card : "transparent"}
                >
                  <Text
                    fontSize={16}
                    fontWeight={isSelected || isToday ? "600" : "400"}
                    color={isSelected ? colors.tint : colors.text}
                  >
                    {format(date, "d")}
                  </Text>
                </YStack>
              </YStack>
            );
          })}
        </XStack>
      </YStack>

      <ScrollView
        flex={1}
        contentContainerStyle={{
          padding: 22,
          paddingTop: 14,
          paddingBottom: 40 + tabInset,
        }}
      >
        {isEmpty ? (
          <YStack alignItems="center" justifyContent="center" paddingTop={60}>
            <Text
              fontSize={18}
              fontWeight="600"
              marginBottom={8}
              color={colors.text}
            >
              {t("routine.emptyTitle")}
            </Text>
            <Text
              fontSize={14}
              textAlign="center"
              marginBottom={24}
              paddingHorizontal={40}
              color={colors.subtext}
            >
              {t("routine.emptyBody")}
            </Text>
            <YStack
              paddingHorizontal={24}
              paddingVertical={12}
              borderRadius={24}
              backgroundColor={colors.primary}
              onPress={() => router.push("/(tabs)/shelf")}
            >
              <Text color={colors.onPrimary} fontWeight="600" fontSize={16}>
                {t("routine.goToShelf")}
              </Text>
            </YStack>
          </YStack>
        ) : (
          <>
            {renderRoutineSection(
              t("routine.morning"),
              <Sun size={20} color={colors.tint} />,
              routineConfig.morning,
              "morning",
            )}
            {renderRoutineSection(
              t("routine.evening"),
              <Moon size={20} color={colors.tint} />,
              routineConfig.evening,
              "evening",
            )}
          </>
        )}
      </ScrollView>
    </TabScreenFrame>
  );
}
