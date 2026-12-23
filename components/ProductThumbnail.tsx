import { Image } from "expo-image";
import { View } from "react-native";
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
  return (
    <View
      accessible={false}
      testID={image ? "product-photo" : "product-placeholder"}
      style={{ width: size, height: size, flexShrink: 0 }}
    >
      <Image
        accessible={false}
        source={image ? { uri: image } : placeholders[productAreaKey(area)]}
        style={{ width: size, height: size, borderRadius: image ? 14 : 0 }}
        contentFit={image ? "cover" : "contain"}
      />
    </View>
  );
}
