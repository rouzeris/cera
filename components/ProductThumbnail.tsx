import { Image } from "expo-image";
import { View } from "react-native";
import { useTheme } from "@/context/theme";
import { productAreaKey, type ProductArea } from "@/utils/product-area";

const placeholders = {
  unassigned: require("../assets/images/placeholders/generic.png"),
  face: require("../assets/images/placeholders/face.png"),
  body: require("../assets/images/placeholders/body.png"),
  scalp: require("../assets/images/placeholders/scalp.png"),
};

// Illustrations are decorative area cues, not assertions about packaging.
export function ProductThumbnail({
  image,
  area,
  size = 56,
}: {
  image?: string | null;
  area?: ProductArea;
  size?: number;
}) {
  const { colors } = useTheme();
  const illustrationSize = Math.round(size * 0.8);
  return (
    <View
      accessible={false}
      testID={image ? "product-photo" : "product-placeholder"}
      style={[
        { width: size, height: size, flexShrink: 0 },
        !image && {
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 12,
          borderWidth: 1,
          borderColor: colors.border + "88",
          backgroundColor: colors.card,
        },
      ]}
    >
      <Image
        accessible={false}
        source={image ? { uri: image } : placeholders[productAreaKey(area)]}
        style={
          image
            ? { width: size, height: size, borderRadius: 14 }
            : {
                width: illustrationSize,
                height: illustrationSize,
                transform: [{ rotate: "-9deg" }],
              }
        }
        contentFit={image ? "cover" : "contain"}
      />
    </View>
  );
}
