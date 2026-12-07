import { defineType, defineField } from "sanity";

const str = (name, title, extra = {}) => defineField({ name, title, type: "string", ...extra });
const list = (name, title, description) => defineField({ name, title, description, type: "array", of: [{ type: "string" }] });
const price = (code) => defineField({ name: "price" + code, title: "Price in " + code, type: "number", validation: (r) => r.min(0) });

export const product = defineType({
  name: "product",
  title: "Products",
  type: "document",
  fields: [
    str("name", "Name", { validation: (r) => r.required() }),
    str("slug", "Web address ending", { description: "For example the-link. Lower case, with dashes.", validation: (r) => r.required() }),
    str("category", "Category"),
    str("type", "Type"),
    str("collection", "Collection"),
    str("capsule", "Capsule"),
    defineField({ name: "description", title: "Description", type: "text", rows: 4 }),
    str("material", "Material"),
    list("colors", "Colours"),
    list("sizes", "Sizes"),
    list("audience", "Who it is for", "For example Women, Men."),
    defineField({ name: "inStock", title: "In stock", type: "boolean", initialValue: true }),
    defineField({ name: "isNew", title: "Show as new", type: "boolean", initialValue: false }),
    defineField({ name: "customAmount", title: "Buyer picks the amount", description: "Turn on for a gift card. The buyer chooses any amount between the two limits below, so the price fields are not used.", type: "boolean", initialValue: false }),
    defineField({ name: "minAmount", title: "Lowest amount (CAD)", type: "number", hidden: ({ parent }) => !parent?.customAmount, validation: (r) => r.min(0) }),
    defineField({ name: "maxAmount", title: "Highest amount (CAD)", type: "number", hidden: ({ parent }) => !parent?.customAmount, validation: (r) => r.min(0) }),
    price("CAD"), price("USD"), price("GBP"), price("EUR"), price("AUD"), price("AED"), price("ZAR"), price("NGN")
  ],
  preview: { select: { title: "name", subtitle: "slug" } }
});

export const siteSettings = defineType({
  name: "siteSettings",
  title: "Site settings",
  type: "document",
  fields: [
    defineField({ name: "launchMode", title: "Launch mode", description: "On shows the one bag site. Off shows the full site.", type: "boolean", initialValue: true }),
    defineField({ name: "launchSale", title: "Launch sale", description: "On shows the Grab your Link button and the product page.", type: "boolean", initialValue: false }),
    defineField({
      name: "pages",
      title: "Pages and sections",
      description: "Add a row to hide a page or section. A page with no row shows.",
      type: "array",
      of: [{
        type: "object",
        name: "pageSwitch",
        fields: [
          str("key", "Key", { description: "For example page.shop", validation: (r) => r.required() }),
          defineField({ name: "show", title: "Show", type: "boolean", initialValue: true })
        ],
        preview: { select: { title: "key", show: "show" }, prepare: ({ title, show }) => ({ title, subtitle: show ? "Shown" : "Hidden" }) }
      }]
    })
  ]
});

export const copyGroup = defineType({
  name: "copyGroup",
  title: "Page copy",
  type: "document",
  fields: [
    str("title", "Group", { description: "For example Home, Brand or Policy.", validation: (r) => r.required() }),
    defineField({
      name: "items",
      title: "Lines",
      type: "array",
      of: [{
        type: "object",
        name: "copyLine",
        fields: [
          str("key", "Key", { validation: (r) => r.required() }),
          defineField({ name: "text", title: "Wording", type: "text", rows: 3 })
        ],
        preview: { select: { title: "key", subtitle: "text" } }
      }]
    })
  ],
  preview: { select: { title: "title" } }
});

export const siteImage = defineType({
  name: "siteImage",
  title: "Images",
  type: "document",
  fields: [
    str("name", "Name", { description: "The name the site uses to find this image.", validation: (r) => r.required() }),
    defineField({ name: "image", title: "Image", type: "image", validation: (r) => r.required() })
  ],
  preview: { select: { title: "name", media: "image" } }
});

export const siteLink = defineType({
  name: "siteLink",
  title: "Links",
  type: "document",
  fields: [
    str("key", "Key", { description: "For example instagram or tiktok.", validation: (r) => r.required() }),
    str("url", "Web address", { validation: (r) => r.required() })
  ],
  preview: { select: { title: "key", subtitle: "url" } }
});

export const look = defineType({
  name: "look",
  title: "Looks",
  type: "document",
  fields: [
    str("name", "Name", { validation: (r) => r.required() }),
    str("audience", "Who it is for"),
    defineField({ name: "blurb", title: "Short line", type: "text", rows: 2 }),
    defineField({ name: "pieces", title: "Pieces", type: "array", of: [{ type: "reference", to: [{ type: "product" }] }] })
  ],
  preview: { select: { title: "name", subtitle: "audience" } }
});

export const schemaTypes = [product, siteSettings, copyGroup, siteImage, siteLink, look];
