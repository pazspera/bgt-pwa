import { onMounted, toValue, watchEffect, type MaybeRefOrGetter } from "vue";

// Acepta un texto fijo, un ref o un getter (el título cambia cuando cambia su valor).
export function useDocumentTitle(title: MaybeRefOrGetter<string>) {
  onMounted(()=> {
    watchEffect(() => {
      document.title = toValue(title);
    });
  })

  return { useDocumentTitle };
}
