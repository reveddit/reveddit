/// <reference types="vite/client" />

// React comes without types here. This much lets a component with typed props
// have a key.
declare namespace JSX {
  interface IntrinsicAttributes {
    key?: string | number
  }
  interface IntrinsicElements {
    [name: string]: any
  }
  interface ElementAttributesProperty {
    props: any
  }
  interface ElementChildrenAttribute {
    children: any
  }
}
