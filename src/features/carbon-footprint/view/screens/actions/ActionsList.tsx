import { useIsFocused } from "@react-navigation/native";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, View, useWindowDimensions } from "react-native";
import { ActivityIndicator, Icon, Text, useTheme } from "react-native-paper";

import {
  Action,
  ActionState,
} from "@carbonFootprint/domain/entities/action/Action";
import { ACTIONS_TOUR_STEP_IDS } from "@carbonFootprint/domain/entities/tour/actionsTour";
import {
  useActionsInState,
  useDoneSavings,
} from "@carbonFootprint/domain/hooks/useActions";
import { ActionCard } from "@carbonFootprint/view/screens/actions/ActionCard";
import { ActionsEmptyState } from "@carbonFootprint/view/screens/actions/ActionsEmptyState";
import { useTourStepEffect } from "@common/tour/useTourStepEffect";
import { formatTonnes } from "@common/utils/formatTonnes";

const maxCardWidth = 300;
const listPadding = 10;
const cardGap = 10;

type Props = {
  state: ActionState;
  isLoading: boolean;
  changeActionState: (action: Action, state: ActionState) => void;
};

export const ActionsList = ({ state, isLoading, changeActionState }: Props) => {
  const { t } = useTranslation("actions");

  const actions = useActionsInState(state);

  // The tour explains the first available action: bring it back into view,
  // the list may have been scrolled far enough to unmount it.
  const listRef = useRef<FlatList<Action>>(null);
  useTourStepEffect(ACTIONS_TOUR_STEP_IDS.savings, () => {
    if (state !== "notStarted") return;
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  });

  const { width } = useWindowDimensions();
  const availableWidth = width - listPadding * 2;
  const columns = Math.max(
    1,
    Math.floor((availableWidth + cardGap) / (maxCardWidth + cardGap)),
  );
  const cardWidth = Math.min(
    maxCardWidth,
    (availableWidth - cardGap * (columns - 1)) / columns,
  );

  // This is a workaround to improve performance (mainly for Profil screen)
  const isFocused = useIsFocused();
  if (!isFocused) return null;

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
        <Text style={{ marginTop: 10 }}>{t("loading")}</Text>
      </View>
    );
  }

  if (actions.length === 0) return <ActionsEmptyState state={state} />;

  const renderActionCardItem = ({
    item: action,
    index,
  }: {
    item: Action;
    index: number;
  }) => (
    <ActionCard
      key={action.id}
      action={action}
      isTourTarget={state === "notStarted" && index === 0}
      width={cardWidth}
      updateState={(newState: ActionState) =>
        changeActionState(action, newState)
      }
    />
  );

  return (
    <FlatList
      ref={listRef}
      key={columns}
      numColumns={columns}
      columnWrapperStyle={
        columns > 1 ? { gap: cardGap, justifyContent: "center" } : undefined
      }
      data={actions}
      ListHeaderComponent={
        state === "done" ? <DoneSummary count={actions.length} /> : null
      }
      renderItem={renderActionCardItem}
      keyExtractor={(action) => action.id.toString()}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        padding: listPadding,
        alignItems: columns > 1 ? undefined : "center",
        gap: cardGap,
      }}
    />
  );
};

const DoneSummary = ({ count }: { count: number }) => {
  const { t } = useTranslation("actions");

  const { colors } = useTheme();

  const doneSavings = useDoneSavings();
  if (doneSavings === 0) return null;

  return (
    <View
      style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
      accessible
    >
      <Icon source="check-circle" size={20} color={colors.primary} />
      <Text variant="titleSmall" style={{ color: colors.primary, flex: 1 }}>
        {t("doneSummary", { tonnes: formatTonnes(doneSavings), count })}
      </Text>
    </View>
  );
};
