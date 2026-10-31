import { useNavigation } from "@react-navigation/native";
import { useContext, useState } from "react";
import { Control, Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import {
  Button,
  Card,
  Divider,
  Icon,
  SegmentedButtons,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { IconSource } from "react-native-paper/lib/typescript/components/Icon";
import {
  DatePickerModal,
  fr,
  registerTranslation,
} from "react-native-paper-dates";

import { EmissionsNavigatorProp } from "@app/EmissionsNavigator";
import { categoryIcons } from "@carbonFootprint/domain/entities/footprints/categoryIcons";
import { categoryOrder } from "@carbonFootprint/domain/entities/footprints/categoryOrder";
import {
  footprintCategories,
  FootprintCategory,
} from "@carbonFootprint/domain/entities/footprints/Footprints";
import {
  CategoryFootprints,
  ImportedSnapshotInput,
  parseDayKey,
  toDayKey,
} from "@carbonFootprint/domain/entities/history/FootprintSnapshot";
import { AddImportedSnapshotResult } from "@carbonFootprint/domain/usecases/history/addImportedFootprintsSnapshot";
import { CategoryBadge } from "@carbonFootprint/view/components/CategoryBadge";
import { maxHistoryContentWidth } from "@carbonFootprint/view/screens/history/HistoryChart";
import { formatLongDate } from "@carbonFootprint/view/screens/history/historyFormat";
import { useCategoryPalette } from "@carbonFootprint/view/theme/categoryPalette";
import { OutlinedCard } from "@common/components/OutlinedCard";
import { posthog } from "@common/config/posthog";
import { UsecasesContext } from "@common/context/UsecasesContext";
import { formatTonnes } from "@common/utils/formatTonnes";

registerTranslation("fr", fr);

type Mode = "total" | "detailed";

type FormValues = {
  date: string | null;
  mode: Mode;
  total: string;
  footprints: Record<FootprintCategory, string>;
};

const defaultValues: FormValues = {
  date: null,
  mode: "total",
  total: "",
  footprints: {
    transport: "",
    food: "",
    housing: "",
    everydayThings: "",
    societalServices: "",
  },
};

type FormError = Exclude<AddImportedSnapshotResult, "added"> | "missingDate";

const kgFormat = new Intl.NumberFormat("fr-FR");

export const AddHistorySnapshot = () => {
  const { t } = useTranslation(["emissions", "common"]);
  const { colors } = useTheme();
  const navigation = useNavigation<EmissionsNavigatorProp>();

  const { addImportedFootprintsSnapshot, fetchLastImportableDay } =
    useContext(UsecasesContext);

  const { control, handleSubmit } = useForm<FormValues>({
    defaultValues,
  });
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [error, setError] = useState<FormError | null>(null);

  const palette = useCategoryPalette();

  const mode = useWatch({ control, name: "mode" });
  const enteredTotal = useWatch({ control, name: "total" });
  const footprints = useWatch({ control, name: "footprints" });
  const detailedTotal = footprintCategories.reduce(
    (sum, category) => sum + Number(footprints[category]),
    0,
  );
  const total = mode === "total" ? Number(enteredTotal) : detailedTotal;

  const onSubmit = (values: FormValues) => {
    if (!values.date) return setError("missingDate");

    const result = addImportedFootprintsSnapshot(_toInput(values, values.date));
    if (result !== "added") return setError(result);

    posthog.capture("history_snapshot_added", {
      detailed: values.mode === "detailed",
    });
    navigation.goBack();
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          gap: 16,
          padding: 16,
          width: "100%",
          maxWidth: maxHistoryContentWidth,
          alignSelf: "center",
        }}
      >
        <OutlinedCard>
          <Card.Content style={{ gap: 12, paddingTop: 16 }}>
            <Text variant="titleSmall">{t("history.add.date")}</Text>

            <Controller
              control={control}
              name="date"
              render={({ field: { value, onChange } }) => (
                <>
                  <Button
                    mode="outlined"
                    icon="calendar"
                    onPress={() => setIsDatePickerOpen(true)}
                  >
                    {value ? formatLongDate(value) : t("history.add.pickDate")}
                  </Button>

                  <DatePickerModal
                    locale="fr"
                    mode="single"
                    visible={isDatePickerOpen}
                    date={value ? parseDayKey(value) : undefined}
                    validRange={{
                      endDate: parseDayKey(fetchLastImportableDay()),
                    }}
                    onDismiss={() => setIsDatePickerOpen(false)}
                    onConfirm={({ date }) => {
                      setIsDatePickerOpen(false);
                      setError(null);
                      if (date) onChange(toDayKey(date));
                    }}
                  />
                </>
              )}
            />
          </Card.Content>
        </OutlinedCard>

        <OutlinedCard>
          <Card.Content style={{ gap: 12, paddingTop: 16 }}>
            <View style={{ gap: 4 }}>
              <Text variant="titleSmall">{t("history.add.footprint")}</Text>
              <Text
                variant="bodyMedium"
                style={{ color: colors.onSurfaceVariant }}
              >
                {t("history.add.intro")}
              </Text>
            </View>

            <Controller
              control={control}
              name="mode"
              render={({ field: { value, onChange } }) => (
                <SegmentedButtons
                  value={value}
                  onValueChange={(newMode) => {
                    setError(null);
                    onChange(newMode);
                  }}
                  buttons={[
                    {
                      value: "total",
                      icon: "sigma",
                      label: t("history.add.totalMode"),
                    },
                    {
                      value: "detailed",
                      icon: "chart-donut",
                      label: t("history.add.detailedMode"),
                    },
                  ]}
                />
              )}
            />

            {mode === "total" ? (
              <KgField
                control={control}
                name="total"
                label={t("history.add.total")}
                icon="sigma"
                color={colors.primary}
                onEdit={() => setError(null)}
              />
            ) : (
              <>
                {categoryOrder.map((category) => (
                  <KgField
                    key={category}
                    control={control}
                    name={`footprints.${category}`}
                    label={t(`categories.${category}`)}
                    icon={categoryIcons[category]}
                    color={palette[category]}
                    onEdit={() => setError(null)}
                  />
                ))}

                <Divider />

                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
                  <CategoryBadge color={colors.primary} icon="sigma" />
                  <Text variant="titleMedium" style={{ flex: 1 }}>
                    {t("history.add.computedTotal")}
                  </Text>
                  <Text variant="titleMedium">
                    {`${kgFormat.format(detailedTotal)} ${t("common:units.kgCO2e")}`}
                  </Text>
                </View>
              </>
            )}

            {total > 0 && (
              <Text
                variant="bodyMedium"
                style={{ textAlign: "right", color: colors.onSurfaceVariant }}
              >
                {t("history.add.inTonnes", {
                  value: formatTonnes(total),
                  unit: t("common:footprintTonnesPerYear"),
                })}
              </Text>
            )}
          </Card.Content>
        </OutlinedCard>
      </ScrollView>

      {/* Pinned, so it stays in reach below the five category fields. */}
      <View
        style={{
          padding: 16,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.outlineVariant,
          backgroundColor: colors.background,
        }}
      >
        <View
          style={{
            width: "100%",
            maxWidth: maxHistoryContentWidth,
            alignSelf: "center",
          }}
        >
          {error && (
            <View
              accessibilityRole="alert"
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                marginBottom: 12,
                paddingVertical: 12,
                paddingHorizontal: 16,
                borderRadius: 12,
                backgroundColor: colors.errorContainer,
              }}
            >
              <Icon
                source="alert-circle-outline"
                size={20}
                color={colors.onErrorContainer}
              />
              <Text
                variant="bodyMedium"
                style={{ flex: 1, color: colors.onErrorContainer }}
              >
                {t(`history.add.errors.${error}`)}
              </Text>
            </View>
          )}

          <Button mode="contained" icon="plus" onPress={handleSubmit(onSubmit)}>
            {t("history.add.submit")}
          </Button>
        </View>
      </View>
    </View>
  );
};

type KgFieldProps = {
  control: Control<FormValues>;
  name: "total" | `footprints.${FootprintCategory}`;
  label: string;
  icon: IconSource;
  color: string;
  onEdit: () => void;
};

const KgField = ({
  control,
  name,
  label,
  icon,
  color,
  onEdit,
}: KgFieldProps) => {
  const { t } = useTranslation("common");

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <CategoryBadge color={color} icon={icon} />

      <Controller
        control={control}
        name={name}
        render={({ field: { value, onChange, onBlur } }) => (
          <TextInput
            mode="outlined"
            dense
            label={label}
            accessibilityLabel={label}
            value={value}
            keyboardType="number-pad"
            right={<TextInput.Affix text={t("units.kg")} />}
            style={{ flex: 1 }}
            onBlur={onBlur}
            onChangeText={(text) => {
              if (!/^\d*$/.test(text)) return;
              onEdit();
              onChange(text);
            }}
          />
        )}
      />
    </View>
  );
};

const _toInput = (values: FormValues, date: string): ImportedSnapshotInput =>
  values.mode === "total"
    ? { date, total: Number(values.total) }
    : {
        date,
        // An empty field reads as zero.
        footprints: Object.fromEntries(
          footprintCategories.map((category) => [
            category,
            Number(values.footprints[category]),
          ]),
        ) as CategoryFootprints,
      };
