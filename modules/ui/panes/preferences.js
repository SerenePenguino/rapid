// @ts-nocheck
import { uiPane } from '../pane';
import { uiSectionPrivacy } from '../sections/privacy';
//import { uiSectionColorSelection } from '../sections/color_selection';
//import { uiSectionColorblindModeOptions } from '../sections/colorblind_mode_options';
import { uiSectionMapInteractionOptions } from '../sections/map_interaction_options';


export function uiPanePreferences(context) {
  const l10n = context.systems.l10n;

  return uiPane(context, 'preferences')
    .key(l10n.t('shortcuts.command.toggle_preferences.key'))
    .label(l10n.t('preferences.title'))
    .description(l10n.t('preferences.description'))
    .iconName('fas-user-cog')
    .sections([
      uiSectionPrivacy(context),
      uiSectionMapInteractionOptions(context),
//      uiSectionColorSelection(context),
//      uiSectionColorblindModeOptions(context)
    ]);
}
