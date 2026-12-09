/**
 * 【SEO owner ★★】结构化数据注入。
 * 注意 replace("<", "\\u003c")：防止数据里出现 </script> 造成 XSS，这是官方推荐写法。
 * 校验工具：Google Rich Results Test / Schema Markup Validator。
 */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
