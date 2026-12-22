declare module 'packery' {
  export type PackeryOptions = {
    itemSelector?: string;
    gutter?: number;
    transitionDuration?: string | number;
    layoutInstant?: boolean;
    initLayout?: boolean;
    resize?: boolean;
    resizeContainer?: boolean;
    percentPosition?: boolean;
  };

  export default class Packery {
    constructor(element: Element, options?: PackeryOptions);
    layout(): void;
    destroy(): void;
  }
}
