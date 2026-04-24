// @ts-nocheck
import { uiModal } from './modal';


export function uiConfirm(context, selection) {
  const l10n = context.systems.l10n;
  const modalSelection = uiModal(selection);

  modalSelection.select('.modal')
    .classed('modal-alert', true);

  const section = modalSelection.select('.content');

  section.append('div')
    .attr('class', 'modal-section header');

  section.append('div')
    .attr('class', 'modal-section message-text');

  const buttons = section.append('div')
    .attr('class', 'modal-section buttons cf');


  modalSelection.okButton = function() {
    buttons
      .append('button')
      .attr('class', 'button ok-button action')
      .on('click.confirm', () => modalSelection.remove())
      .text(l10n?.t('confirm.okay') ?? 'Okay')
      .node()
      .focus();

    return modalSelection;
  };


  return modalSelection;
}
