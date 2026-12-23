import { XStack, Text, YStack } from "tamagui";
import { useTheme } from "@/context/theme";

type Props = {
  title: string;
  rightElement?: React.ReactNode;
};

export function PageTitleBar({ title, rightElement }: Props) {
  const { colors } = useTheme();

  return (
    <XStack
      paddingHorizontal={22}
      paddingTop={12}
      paddingBottom={12}
      alignItems="center"
      gap={8}
    >
      <Text
        accessibilityRole="header"
        flex={1}
        fontSize={30}
        fontWeight="bold"
        lineHeight={36}
        letterSpacing={-0.7}
        color={colors.text}
        minHeight={44}
        paddingVertical={4}
      >
        {title}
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
  );
}
