import { ProductAreaPicker } from "@/components/ProductAreaPicker";
import { productAreaKey, type ProductAreaFilter } from "@/utils/product-area";

import React, { useState, useMemo, useCallback } from "react";
import { Alert, FlatList, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, YStack, XStack, Text } from "tamagui";
import { useCosmetics, Product } from "@/context/cosmetics";
import { useTheme } from "@/context/theme";
import { useIntl } from "@/context/intl";
import { PageTitleBar } from "@/components/PageTitleBar";
import {
  Plus,
  Pencil,
  Trash2,
  Clock,
  AlertCircle,
  ShieldAlert,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Zap,
} from "lucide-react-native";
import { useRouter } from "expo-router";
import { addMonths, differenceInDays, parseISO } from "date-fns";
import { Image } from "expo-image";
import {
  detectConflicts,
  detectIngredients,
  type DetectedConflict,
} from "@/constants/ingredients";

type ShelfColors = ReturnType<typeof useTheme>["colors"];
type TranslateFn = ReturnType<typeof useIntl>["t"];

type ExpirationStatus = {
  status: "expired" | "warning" | "good";
  label: string;
  color: string;
};

function computeExpiration(
  product: Product,
  colors: ShelfColors,
  t: TranslateFn,
): ExpirationStatus | null {
  if (!product.openedAt || !product.periodAfterOpening) return null;

  const openedDate = parseISO(product.openedAt);
  const expirationDate = addMonths(openedDate, product.periodAfterOpening);
  const daysLeft = differenceInDays(expirationDate, new Date());

  if (daysLeft < 0)
    return {
      status: "expired",
      label: t("shelf.expired", { count: Math.abs(daysLeft) }),
      color: colors.error,
    };
  if (daysLeft <= 30)
    return {
      status: "warning",
      label: t("shelf.daysLeft", { count: daysLeft }),
      color: "#F59E0B",
    };
  return {
    status: "good",
    label: t("shelf.daysLeft", { count: daysLeft }),
    color: colors.success,
  };
}

const ProductRow = React.memo(function ProductRow({
  product,
  tags,
  expiration,
  onEdit,
  onRemove,
  colors,
  t,
}: {
  product: Product;
  tags: string[];
  expiration: ExpirationStatus | null;
  onEdit: (product: Product) => void;
  onRemove: (product: Product) => void;
  colors: ShelfColors;
  t: TranslateFn;
}) {
  return (
    <XStack
      alignItems="center"
      justifyContent="space-between"
      borderRadius={20}
      padding={16}
      marginBottom={12}
      backgroundColor={colors.card}
      shadowColor="#000"
      shadowOffset={{ width: 0, height: 2 }}
      shadowOpacity={0.05}
      shadowRadius={8}
      elevation={2}
    >
      <XStack alignItems="center" flex={1} minWidth={0}>
        <YStack
          width={56}
          height={56}
          borderRadius={16}
          justifyContent="center"
          alignItems="center"
          marginRight={16}
          overflow="hidden"
          backgroundColor={colors.border}
        >
          {product.image ? (
            <Image
              source={{ uri: product.image }}
              style={{ width: "100%", height: "100%" }}
              contentFit="cover"
            />
          ) : (
            <Text
              fontSize={18}
              fontWeight="600"
              textTransform="uppercase"
              color={colors.subtext}
            >
              {product.brand.substring(0, 1)}
              {product.name.substring(0, 1)}
            </Text>
          )}
        </YStack>
        <YStack flex={1}>
          <Text
            fontSize={11}
            fontWeight="600"
            marginBottom={2}
            textTransform="uppercase"
            letterSpacing={0.5}
            color={colors.tint}
          >
            {product.brand}
          </Text>
          <Text
            fontSize={15}
            fontWeight="600"
            marginBottom={4}
            color={colors.text}
            numberOfLines={1}
          >
            {product.name}
          </Text>

          {tags.length > 0 && (
            <XStack flexWrap="wrap" gap={4} marginBottom={4}>
              {tags.slice(0, 3).map((tag) => (
                <YStack
                  key={tag}
                  paddingHorizontal={8}
                  paddingVertical={2}
                  borderRadius={8}
                  backgroundColor={colors.tint + "15"}
                >
                  <Text fontSize={10} fontWeight="600" color={colors.tint}>
                    {tag}
                  </Text>
                </YStack>
              ))}
            </XStack>
          )}

          {expiration ? (
            <XStack alignItems="center">
              <YStack marginRight={4}>
                {expiration.status === "expired" ? (
                  <AlertCircle size={13} color={expiration.color} />
                ) : (
                  <Clock size={13} color={expiration.color} />
                )}
              </YStack>
              <Text fontSize={12} fontWeight="500" color={expiration.color}>
                {expiration.label}
              </Text>
            </XStack>
          ) : (
            <Text fontSize={12} color={colors.subtext}>
              {t("shelf.notOpened")}
            </Text>
          )}
        </YStack>
      </XStack>

      <XStack flexShrink={0}>
        <YStack
          width={44}
          height={44}
          justifyContent="center"
          alignItems="center"
          role="button"
          aria-label={t("edit.action", { name: product.name })}
          onPress={() => onEdit(product)}
        >
          <Pencil size={18} color={colors.subtext} />
        </YStack>
        <YStack
          width={44}
          height={44}
          justifyContent="center"
          alignItems="center"
          role="button"
          aria-label={`${t("common.delete")} ${product.name}`}
          onPress={() => onRemove(product)}
        >
          <Trash2 size={20} color={colors.subtext} />
        </YStack>
      </XStack>
    </XStack>
  );
});

const ConflictCard = ({
  conflict,
  isExpanded,
  colors,
  onToggle,
}: {
  conflict: DetectedConflict;
  isExpanded: boolean;
  colors: ShelfColors;
  onToggle: () => void;
}) => {
  const isHigh = conflict.severity === "high";

  return (
    <YStack
      borderRadius={16}
      marginBottom={8}
      overflow="hidden"
      backgroundColor={isHigh ? colors.error + "10" : "#F59E0B12"}
      borderWidth={1}
      borderColor={isHigh ? colors.error + "25" : "#F59E0B25"}
    >
      <XStack padding={14} alignItems="center" onPress={onToggle}>
        <YStack
          width={32}
          height={32}
          borderRadius={10}
          justifyContent="center"
          alignItems="center"
          marginRight={12}
          backgroundColor={isHigh ? colors.error + "20" : "#F59E0B20"}
        >
          <AlertTriangle size={16} color={isHigh ? colors.error : "#F59E0B"} />
        </YStack>
        <YStack flex={1}>
          <Text fontSize={14} fontWeight="600" color={colors.text}>
            {conflict.shortWarning}
          </Text>
          <Text fontSize={12} color={colors.subtext} marginTop={2}>
            {conflict.productA.brand} · {conflict.productA.name}
          </Text>
          <Text fontSize={12} color={colors.subtext}>
            {conflict.productB.brand} · {conflict.productB.name}
          </Text>
        </YStack>
        <YStack padding={4}>
          {isExpanded ? (
            <ChevronUp size={16} color={colors.subtext} />
          ) : (
            <ChevronDown size={16} color={colors.subtext} />
          )}
        </YStack>
      </XStack>

      {isExpanded && (
        <YStack paddingHorizontal={14} paddingBottom={14} paddingTop={0}>
          <YStack padding={12} borderRadius={12} backgroundColor={colors.card}>
            <Text fontSize={13} lineHeight={20} color={colors.text}>
              {conflict.reason}
            </Text>
          </YStack>
        </YStack>
      )}
    </YStack>
  );
};

const ConflictBanner = ({
  conflicts,
  showAllConflicts,
  setShowAllConflicts,
  expandedConflict,
  setExpandedConflict,
  showDetailedConflicts,
  colors,
  t,
}: {
  conflicts: DetectedConflict[];
  showAllConflicts: boolean;
  setShowAllConflicts: (value: boolean) => void;
  expandedConflict: number | null;
  setExpandedConflict: (value: number | null) => void;
  showDetailedConflicts: boolean;
  colors: ShelfColors;
  t: TranslateFn;
}) => {
  if (conflicts.length === 0) return null;

  if (!showDetailedConflicts) {
    const seenPairs = new Set<string>();
    const rows = conflicts.flatMap(({ productA, productB }) => {
      const key = JSON.stringify([productA.id, productB.id].sort());
      if (seenPairs.has(key)) return [];
      seenPairs.add(key);
      return [
        <Text key={key} fontSize={13} lineHeight={18} color={colors.subtext}>
          {t("ingredients.compactConflict", {
            productA: productA.name,
            productB: productB.name,
          })}
        </Text>,
      ];
    });

    return (
      <YStack paddingHorizontal={4} paddingVertical={8} gap={4}>
        {rows}
      </YStack>
    );
  }

  const visibleConflicts = showAllConflicts ? conflicts : conflicts.slice(0, 3);
  const highSeverityCount = conflicts.filter(
    (c) => c.severity === "high",
  ).length;

  return (
    <YStack paddingHorizontal={20} paddingTop={4} paddingBottom={8}>
      <YStack
        borderRadius={20}
        padding={16}
        backgroundColor={
          highSeverityCount > 0 ? colors.error + "08" : "#F59E0B08"
        }
        borderWidth={1}
        borderColor={highSeverityCount > 0 ? colors.error + "20" : "#F59E0B20"}
      >
        <XStack alignItems="center" marginBottom={12}>
          <YStack
            width={36}
            height={36}
            borderRadius={12}
            justifyContent="center"
            alignItems="center"
            marginRight={12}
            backgroundColor={
              highSeverityCount > 0 ? colors.error + "18" : "#F59E0B18"
            }
          >
            <ShieldAlert
              size={20}
              color={highSeverityCount > 0 ? colors.error : "#F59E0B"}
            />
          </YStack>
          <YStack flex={1}>
            <Text fontSize={15} fontWeight="700" color={colors.text}>
              {t("ingredients.conflictsDetected", {
                count: conflicts.length,
              })}
            </Text>
            <Text fontSize={12} color={colors.subtext}>
              {highSeverityCount > 0
                ? t("ingredients.highSeverity", { count: highSeverityCount })
                : t("ingredients.reviewCombinations")}
            </Text>
          </YStack>
        </XStack>

        {visibleConflicts.map((conflict, index) => (
          <ConflictCard
            key={`${conflict.productA.id}-${conflict.productB.id}-${index}`}
            conflict={conflict}
            isExpanded={expandedConflict === index}
            colors={colors}
            onToggle={() =>
              setExpandedConflict(expandedConflict === index ? null : index)
            }
          />
        ))}

        {conflicts.length > 3 && (
          <YStack
            alignItems="center"
            paddingTop={8}
            onPress={() => setShowAllConflicts(!showAllConflicts)}
          >
            <Text fontSize={13} fontWeight="600" color={colors.tint}>
              {showAllConflicts
                ? t("ingredients.showLess")
                : t("ingredients.showMore", { count: conflicts.length - 3 })}
            </Text>
          </YStack>
        )}
      </YStack>
    </YStack>
  );
};

const NoConflictsBadge = ({
  productCount,
  conflictCount,
  colors,
  t,
}: {
  productCount: number;
  conflictCount: number;
  colors: ShelfColors;
  t: TranslateFn;
}) => {
  if (productCount < 2 || conflictCount > 0) return null;

  return (
    <YStack paddingHorizontal={20} paddingTop={4} paddingBottom={8}>
      <XStack
        borderRadius={16}
        padding={14}
        alignItems="center"
        backgroundColor={colors.success + "10"}
        borderWidth={1}
        borderColor={colors.success + "20"}
      >
        <YStack
          width={32}
          height={32}
          borderRadius={10}
          justifyContent="center"
          alignItems="center"
          marginRight={12}
          backgroundColor={colors.success + "20"}
        >
          <Zap size={16} color={colors.success} />
        </YStack>
        <YStack flex={1}>
          <Text fontSize={14} fontWeight="600" color={colors.success}>
            {t("ingredients.compatibleTitle")}
          </Text>
          <Text fontSize={12} color={colors.subtext}>
            {t("ingredients.compatibleBody")}
          </Text>
        </YStack>
      </XStack>
    </YStack>
  );
};

export default function ShelfScreen() {
  const { products, removeProduct, changeProductArea } = useCosmetics();
  const router = useRouter();
  const { colors, isLoaded, showDetailedConflicts } = useTheme();
  const { t } = useIntl();
  const [expandedConflict, setExpandedConflict] = useState<number | null>(null);
  const [showAllConflicts, setShowAllConflicts] = useState(false);

  const [area, setArea] = useState<ProductAreaFilter>();
  const [editingArea, setEditingArea] = useState<string>();
  const visibleProducts = area
    ? products.filter((item) => productAreaKey(item.area) === area)
    : products;
  const conflicts = useMemo(() => detectConflicts(products), [products]);

  const productMeta = useMemo(() => {
    const map = new Map<
      string,
      { tags: string[]; expiration: ExpirationStatus | null }
    >();
    for (const product of products) {
      map.set(product.id, {
        tags: detectIngredients(product.name),
        expiration: computeExpiration(product, colors, t),
      });
    }
    return map;
  }, [products, colors, t]);

  const confirmRemoveProduct = useCallback(
    (product: Product) => {
      const remove = () => removeProduct(product.id);
      const title = t("shelf.deleteTitle");
      const body = t("shelf.deleteBody", { name: product.name });

      if (Platform.OS === "web") {
        if (window.confirm(`${title}\n\n${body}`)) remove();
        return;
      }

      Alert.alert(title, body, [
        { text: t("common.cancel"), style: "cancel" },
        { text: t("common.delete"), style: "destructive", onPress: remove },
      ]);
    },
    [removeProduct, t],
  );

  const editProduct = useCallback(
    ({ id }: Product) =>
      router.push({ pathname: "/add-product", params: { editId: id } }),
    [router],
  );

  const renderItem = ({ item }: { item: Product }) => {
    const meta = productMeta.get(item.id);
    return (
      <YStack marginBottom={8}>
        <ProductRow
          product={item}
          tags={meta?.tags ?? []}
          expiration={meta?.expiration ?? null}
          onEdit={editProduct}
          onRemove={confirmRemoveProduct}
          colors={colors}
          t={t}
        />
        {editingArea === item.id ? (
          <ProductAreaPicker
            value={productAreaKey(item.area)}
            showUnassigned
            onChange={(area) =>
              changeProductArea(
                { id: item.id, area: area === "unassigned" ? undefined : area },
                {
                  onSuccess: () => setEditingArea(undefined),
                  onError: () => {
                    if (Platform.OS === "web") window.alert(t("error.message"));
                    else Alert.alert(t("common.oops"), t("error.message"));
                  },
                },
              )
            }
          />
        ) : (
          <Button
            size="$2"
            minHeight={44}
            alignSelf="flex-start"
            accessibilityLabel={`${t("area.label")}: ${item.name} · ${t(`area.${productAreaKey(item.area)}`)}`}
            onPress={() => setEditingArea(item.id)}
          >
            {t(`area.${productAreaKey(item.area)}`)}
          </Button>
        )}
      </YStack>
    );
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={["top"]}
    >
      <PageTitleBar
        title={t("shelf.title")}
        rightElement={
          <YStack
            width={40}
            height={40}
            borderRadius={20}
            justifyContent="center"
            alignItems="center"
            backgroundColor={colors.tint}
            shadowOffset={{ width: 0, height: 4 }}
            shadowOpacity={0.3}
            shadowRadius={8}
            elevation={4}
            onPress={() => router.push("/add-product")}
            role="button"
            aria-label={t("add.title")}
            hitSlop={8}
          >
            <Plus size={24} color={colors.onTint} />
          </YStack>
        }
      />

      <FlatList
        data={visibleProducts}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 4,
          paddingBottom: 20,
        }}
        ListHeaderComponent={
          <>
            {products.length > 0 && (
              <YStack gap={6} marginVertical={8}>
                <ProductAreaPicker
                  value={area}
                  showUnassigned
                  onChange={(value) => {
                    setEditingArea(undefined);
                    setArea(value === area ? undefined : value);
                  }}
                />
                {area && (
                  <Button
                    alignSelf="flex-start"
                    onPress={() => setArea(undefined)}
                  >
                    {t("journal.allProducts")}
                  </Button>
                )}
              </YStack>
            )}
            {isLoaded && (
              <>
                <ConflictBanner
                  conflicts={conflicts}
                  showAllConflicts={showAllConflicts}
                  setShowAllConflicts={setShowAllConflicts}
                  expandedConflict={expandedConflict}
                  setExpandedConflict={setExpandedConflict}
                  showDetailedConflicts={showDetailedConflicts}
                  colors={colors}
                  t={t}
                />
                {showDetailedConflicts && (
                  <NoConflictsBadge
                    productCount={products.length}
                    conflictCount={conflicts.length}
                    colors={colors}
                    t={t}
                  />
                )}
              </>
            )}
          </>
        }
        ListEmptyComponent={
          area ? (
            <Text color={colors.subtext}>{t("shelf.emptyTitle")}</Text>
          ) : (
            <YStack alignItems="center" justifyContent="center" paddingTop={60}>
              <Text
                fontSize={18}
                fontWeight="600"
                marginBottom={8}
                color={colors.text}
              >
                {t("shelf.emptyTitle")}
              </Text>
              <Text
                fontSize={14}
                textAlign="center"
                marginBottom={24}
                paddingHorizontal={40}
                lineHeight={20}
                color={colors.subtext}
              >
                {t("shelf.emptyBody")}
              </Text>
              <YStack
                paddingHorizontal={24}
                paddingVertical={14}
                borderRadius={24}
                backgroundColor={colors.tint}
                onPress={() => router.push("/add-product")}
              >
                <Text color={colors.onTint} fontWeight="600" fontSize={16}>
                  {t("shelf.addFirst")}
                </Text>
              </YStack>
            </YStack>
          )
        }
      />
    </SafeAreaView>
  );
}
