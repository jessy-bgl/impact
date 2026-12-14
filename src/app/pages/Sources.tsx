import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";
import { Card, Text } from "react-native-paper";

import { OutlinedCard } from "@common/components/OutlinedCard";
import { openUrl } from "@common/utils/openUrl";

type DataSource = {
  id: string;
  name: string;
  description: string;
  url: string;
};

export const Sources = () => {
  const { t } = useTranslation("menu");

  const dataSources: DataSource[] = [
    {
      id: "ademe",
      name: t("sources.ademe"),
      description: t("sources.ademeDescription"),
      url: "https://www.ademe.fr/",
    },
    {
      id: "ngc",
      name: t("sources.ngc"),
      description: t("sources.ngcDescription"),
      url: "https://nosgestesclimat.fr/",
    },
    {
      id: "impact-co2",
      name: t("sources.impactCO2"),
      description: t("sources.impactCO2Description"),
      url: "https://impactco2.fr/",
    },
  ];

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
      <Text variant="bodyMedium">{t("sources.disclaimer")}</Text>
      {dataSources.map((source) => (
        <OutlinedCard key={source.id} onPress={() => openUrl(source.url)}>
          <Card.Content style={{ gap: 4 }}>
            <Text variant="titleMedium" style={{ fontWeight: "600" }}>
              {source.name}
            </Text>
            <Text variant="bodyMedium">{source.description}</Text>
          </Card.Content>
        </OutlinedCard>
      ))}
    </ScrollView>
  );
};
