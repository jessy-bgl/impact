// Image assets mapping for cross-platform compatibility
export const ImageAssets = {
  ecology: require("@assets/images/ecology.gif"),
  food: require("@assets/images/food.png"),
  goods: require("@assets/images/goods.png"),
  house: require("@assets/images/house.png"),
  public_services: require("@assets/images/public_services.png"),
  transport: require("@assets/images/transport.png"),
} as const;

export const getImageAsset = (key: keyof typeof ImageAssets): string | null => {
  return ImageAssets[key] || null;
};
