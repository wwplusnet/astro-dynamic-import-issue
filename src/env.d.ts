declare namespace App {
  interface Locals {
    addTags: (tag: string | string[]) => void;
    updateSlug: (slug: string) => void;
  }
}
