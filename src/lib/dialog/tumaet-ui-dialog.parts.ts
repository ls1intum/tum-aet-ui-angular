import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogShortcut, DialogTitle, DialogTrigger, DialogViewport } from '@ui-sdk/angular/dialog';

/** Import the SDK's Dialog parts together to compose a dialog on native elements. */
export const TumAetUiDialogParts = [Dialog, DialogTrigger, DialogShortcut, DialogBackdrop, DialogViewport, DialogContent, DialogTitle, DialogDescription, DialogClose] as const;
