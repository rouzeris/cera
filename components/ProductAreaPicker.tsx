import { Button, Text, XStack, YStack } from "tamagui";
import { useIntl } from "@/context/intl";
import { useTheme } from "@/context/theme";
import { productAreas, type ProductAreaFilter } from "@/utils/product-area";

export function ProductAreaPicker({
  value,
  onChange,
  showUnassigned = false,
}: {
  value?: ProductAreaFilter;
  onChange: (area: ProductAreaFilter) => void;
  showUnassigned?: boolean;
}) {
  const { t } = useIntl();
  const { colors } = useTheme();
  const choices = showUnassigned
    ? [...productAreas, "unassigned" as const]
    : productAreas;
  return (
    <YStack gap={6}>
      <Text color={colors.subtext}>{t("area.label")}</Text>
      <XStack gap={6} flexWrap="wrap">
        {choices.map((area) => (
          <Button
            key={area}
            size="$3"
            minHeight={44}
            maxWidth="100%"
            aria-pressed={value === area}
            accessibilityState={{ selected: value === area }}
            borderRadius={18}
            borderColor={value === area ? colors.primary : colors.border + "88"}
            borderWidth={1}
            backgroundColor={value === area ? colors.primary : colors.card}
            color={value === area ? colors.onPrimary : colors.text}
            hoverStyle={{
              backgroundColor: value === area ? colors.primary : colors.bloom,
            }}
            pressStyle={{ opacity: 0.8 }}
            onPress={() => onChange(area)}
          >
            {t(`area.${area}`)}
          </Button>
        ))}
      </XStack>
    </YStack>
  );
}
