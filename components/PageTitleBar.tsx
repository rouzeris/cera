import { XStack, Text, YStack } from "tamagui";
import { useTheme } from "@/context/theme";

type Props = {
  title: string;
  rightElement?: React.ReactNode;
};

export function PageTitleBar({ title, rightElement }: Props) {
  const { colors } = useTheme();

  return (
    <YStack paddingHorizontal={22} paddingTop={12} paddingBottom={18} gap={12}>
      <XStack alignItems="center" justifyContent="space-between" height={44}>
        <Text
          fontSize={26}
          fontWeight="bold"
          letterSpacing={-1}
          color={colors.text}
          accessibilityLabel="cera."
        >
          cera<Text color={colors.tint}>.</Text>
        </Text>
        {rightElement && (
          <YStack
            width={44}
            height={44}
            alignItems="center"
            justifyContent="center"
          >
            {rightElement}
          </YStack>
        )}
      </XStack>
      <Text
        fontSize={30}
        fontWeight="bold"
        lineHeight={36}
        letterSpacing={-0.7}
        color={colors.text}
      >
        {title}
      </Text>
    </YStack>
  );
}
