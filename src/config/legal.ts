// Fill with verified business details before publishing final legal documents.
export const legal = {
  operator: process.env.NEXT_PUBLIC_OPERATOR_NAME?.trim() || "[Укажите ФИО или полное наименование оператора]",
  status: "[Укажите статус исполнителя]",
  registration: "[Укажите применимые ИНН и регистрационные сведения]",
  address: "[Укажите адрес для юридически значимых обращений]",
  email: "[Укажите рабочий email для обращений по персональным данным]",
};
