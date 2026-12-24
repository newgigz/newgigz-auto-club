import test from 'node:test';
import assert from 'node:assert/strict';
import {canDealerTransition,dealerInventoryTransitions} from '../inventory-lifecycle.mjs';
for(const status of ['draft','pending_review','rejected','published','sold','archived','unknown',null]){
 test('dealer cannot publish from '+status,()=>assert.equal(canDealerTransition(status,'published'),false));
}
test('published can be sold',()=>assert.equal(canDealerTransition('published','sold'),true));
test('draft can be archived',()=>assert.equal(canDealerTransition('draft','archived'),true));
test('sold cannot be reactivated',()=>assert.deepEqual(dealerInventoryTransitions('sold'),[]));
test('archived cannot be reactivated',()=>assert.deepEqual(dealerInventoryTransitions('archived'),[]));
