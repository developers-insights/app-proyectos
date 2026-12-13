/* La fecha llega como respuesta del formulario de Speed Funnels, escrita como la
   puso el cliente: se muestra tal cual porque 03/04 es ambiguo entre países. */
export function fechaDeNacimiento(client, project) {
  const propia = (client?.birthDate || '').trim()
  if (propia) return propia
  const respuesta = (project?.onboardingAnswers || []).find((a) => /nacimiento|date of birth|birth ?date/i.test(a?.label || ''))
  return (respuesta?.value || '').trim()
}
