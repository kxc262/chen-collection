// The choices and length limits on the Request form. The page shows them and
// the Worker checks each request against them, so change them here only.
import { services } from './services.js';

export const question = 'Question';
export const needs = [...services.map((service) => service.label), question];
export const flexes = ['No, these are fixed', 'Yes, by a few days', 'Yes, by weeks or months', 'I have not picked dates'];
export const budgets = ['Not sure yet', 'Under $2,000', '$2,000 to $5,000', '$5,000 to $10,000', 'Over $10,000'];
export const states = 'Alabama,Alaska,Arizona,Arkansas,California,Colorado,Connecticut,Delaware,District of Columbia,Florida,Georgia,Hawaii,Idaho,Illinois,Indiana,Iowa,Kansas,Kentucky,Louisiana,Maine,Maryland,Massachusetts,Michigan,Minnesota,Mississippi,Missouri,Montana,Nebraska,Nevada,New Hampshire,New Jersey,New Mexico,New York,North Carolina,North Dakota,Ohio,Oklahoma,Oregon,Pennsylvania,Rhode Island,South Carolina,South Dakota,Tennessee,Texas,Utah,Vermont,Virginia,Washington,West Virginia,Wisconsin,Wyoming,Outside the United States'.split(',');

export const maxPeople = 99;
export const maxLength = { from: 100, where: 200, ages: 100, name: 100, email: 254, referrer: 100, notes: 4000 };

// People never see this field. Spam programs fill in every field they find.
export const trap = 'subject';
