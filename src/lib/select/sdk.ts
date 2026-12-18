import {
    Select,
    SelectClear,
    SelectContent,
    SelectEmpty,
    SelectInput,
    SelectItem,
    SelectItemIndicator,
    SelectLabel,
    SelectList,
    SelectTrigger,
    SelectValue,
} from '@ui-sdk/angular/select';

/** Import these SDK parts together to compose a select directly on native elements. */
export const AetSelect = [
    Select,
    SelectLabel,
    SelectTrigger,
    SelectValue,
    SelectClear,
    SelectContent,
    SelectInput,
    SelectList,
    SelectEmpty,
    SelectItem,
    SelectItemIndicator,
] as const;
