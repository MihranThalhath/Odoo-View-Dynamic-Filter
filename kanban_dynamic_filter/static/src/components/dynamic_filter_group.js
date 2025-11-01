/** @odoo-module **/

import {Component, xml} from "@odoo/owl";
import {KanbanDynamicFilter} from "./dynamic_filter";

export class KanbanDynamicFilterGroup extends Component {
    static template = xml`
        <div class="d-flex flex-wrap">
            <t t-foreach="props.filterFields" t-as="field" t-key="field.field_name">
                <KanbanDynamicFilter
                    fieldConfig="field"
                    onValueSelected="(fieldName, value) => props.onFilterValueSelected(fieldName, value)"
                />
            </t>
        </div>
    `;
    static components = {KanbanDynamicFilter};
    static props = {
        filterFields: {type: Array},
        onFilterValueSelected: {type: Function},
    };
}
