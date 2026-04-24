// @ts-nocheck
/* eslint-disable */
import { describe, it } from 'bun:test';
import { assert } from 'chai';
import * as Rapid from '../../../modules/headless';


describe('validateInvalidFormat', () => {
  const context = new Rapid.MockContext();
  context.systems = {
    l10n:  new Rapid.LocalizationSystem(context)
  };

  const validator = Rapid.validateInvalidFormat(context);

});
