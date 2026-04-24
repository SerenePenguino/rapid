// @ts-nocheck
import { uiIcon } from './icon';
import { uiDataHeader } from './data_header';
import { uiSectionRawTagEditor } from './sections/raw_tag_editor';


export function uiDataEditor(context) {
  const l10n = context.systems.l10n;
  const dataHeader = uiDataHeader(context);
  const rawTagEditor = uiSectionRawTagEditor(context, 'custom-data-tag-editor')
    .readOnlyTags([/./]);

  let _datum;


  function dataEditor($selection) {
    const $header = $selection.selectAll('.header')
      .data([0]);

    const $$header = $header.enter()
      .append('div')
      .attr('class', 'header fillL');

    $$header
      .append('button')
      .attr('class', 'close')
      .on('click', () => context.enter('browse'))
      .call(uiIcon('#rapid-icon-close'));

    $$header
      .append('h3')
      .text(l10n.t('map_data.title'));


    let $body = $selection.selectAll('.body')
      .data([0]);

    $body = $body.enter()
      .append('div')
      .attr('class', 'body')
      .merge($body);

    const $editor = $body.selectAll('.data-editor')
      .data([0]);

    // enter/update
    $editor.enter()
      .append('div')
      .attr('class', 'modal-section data-editor')
      .merge($editor)
      .call(dataHeader.datum(_datum));

    const $rawTagEditor = $body.selectAll('.data-tag-editor')
      .data([0]);

    // enter/update
    $rawTagEditor.enter()
      .append('div')
      .attr('class', 'data-tag-editor')
      .merge($rawTagEditor)
      .call(rawTagEditor
        .tags((_datum?.properties) || {})
        .state('hover')
        .render
      )
      .selectAll('textarea.tag-text')
      .attr('readonly', true)
      .classed('readonly', true);
  }


  dataEditor.datum = function(val) {
    if (!arguments.length) return _datum;
    _datum = val;
    return this;
  };


  return dataEditor;
}
