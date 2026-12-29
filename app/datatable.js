"use strict";
class DataTable {
    constructor(selector, settings = {
        showCheckboxes: true,
        showHeaderButtons: true,
        showSearch: true,
        numberOfEntries: 10,
        headerButtons: []
    }) {
        this._selector = selector;
        this._data = {
            settings: settings,
            headers: [],
            items: [],
            selected: [],
            sorted: -1,
            reversed: false
        };
        this._pagination = new Pagination();
    }
    createFromTable() {
        this.tokenizeTable();
        this.makeTable();
    }
    tokenizeTable() {
        var _a, _b, _c;
        const el = document.querySelector(this._selector);
        if ((el === null || el === void 0 ? void 0 : el.tagName.toLowerCase()) != 'table')
            throw new Error('Table is required. ' + (el === null || el === void 0 ? void 0 : el.tagName));
        const headers = Array.from((_a = el.querySelector('thead tr')) === null || _a === void 0 ? void 0 : _a.children);
        const trs = Array.from((_b = el.querySelector('tbody')) === null || _b === void 0 ? void 0 : _b.children);
        ((_c = this._data.settings) === null || _c === void 0 ? void 0 : _c.showCheckboxes) ? this._data.headers.push('') : ''; //empty cell for the checkboxes
        headers.forEach(element => {
            this._data.headers.push(element.textContent);
        });
        trs.forEach(x => {
            const tr = [].slice.call(x.children);
            let item = {
                id: this.generateUUID(),
                values: []
            };
            tr.forEach(td => {
                item.values.push(td.textContent);
            });
            this._data.items.push(item);
        });
        this._data.copy = [...this._data.items];
        //console.log(this._data.copy);
        //configure pagination
        this._pagination.initPagination(this._data.copy.length, this._data.settings.numberOfEntries);
    }
    renderRows(container) {
        const tbody = container.querySelector('tbody');
        tbody.innerHTML = '';
        let i = 0;
        const { pointer, limit, total } = this._pagination;
        const { showCheckboxes } = this._data.settings;
        const columnOffset = showCheckboxes ? 1 : 0;
        let rowsHtml = '';
        for (i = pointer; i < limit; i++) {
            if (i >= total)
                break;
            const { id, values } = this._data.copy[i];
            const checked = this.isChecked(id);
            let data = '';
            // checkbox added
            if (showCheckboxes) {
                data += `<td class="table-checkbox">
                            <input type="checkbox" class="datatable-checkbox" data-id="${id}" ${checked ? 'checked' : ''}>
                        </td>`;
            }
            values.forEach((cell, cellIndex) => {
                let classCellSorted = '';
                if (this._data.sorted >= 0 && cellIndex === this._data.sorted - columnOffset) {
                    classCellSorted = 'cell-sorted';
                }
                data += `<td class="${classCellSorted}">${cell}</td>`;
            });
            rowsHtml += `<tr>${data}</tr>`;
        }
        tbody.innerHTML = rowsHtml;
        // checkbox event listener
        if (showCheckboxes) {
            container.querySelectorAll('.datatable-checkbox').forEach(checkbox => {
                checkbox.addEventListener('click', e => {
                    const element = e.target;
                    const id = element.getAttribute('data-id');
                    if (element.checked) {
                        const item = this.getItem(id);
                        this._data.selected.push(item);
                    }
                    else {
                        this.removeSelected(id);
                    }
                });
            });
        }
    }
    getIteratedButtons(start, end) {
        let res = '';
        for (let i = start; i <= end; i++) {
            if (i === this._pagination.actual) {
                res += `<li><span class="active">${i}</span></li>`;
            }
            else {
                res += `<li><button data-page="${i}">${i}</button></li>`;
            }
        }
        return res;
    }
    renderPagesButtons(container, mainContainer) {
        container.innerHTML = '';
        const totalPages = this._pagination.noPages;
        if (totalPages <= 0) {
            return;
        }
        let pages = '';
        const actualIndex = this._pagination.actual;
        if (totalPages <= 7) {
            pages += this.getIteratedButtons(1, totalPages);
        }
        else if (actualIndex <= 4) {
            pages += this.getIteratedButtons(1, 5);
            pages += '<li>...</li>';
            pages += this.getIteratedButtons(totalPages, totalPages);
        }
        else if (actualIndex >= totalPages - 3) {
            pages += this.getIteratedButtons(1, 1);
            pages += '<li>...</li>';
            pages += this.getIteratedButtons(totalPages - 4, totalPages);
        }
        else {
            pages += this.getIteratedButtons(1, 1);
            pages += '<li>...</li>';
            pages += this.getIteratedButtons(actualIndex - 1, actualIndex + 1);
            pages += '<li>...</li>';
            pages += this.getIteratedButtons(totalPages, totalPages);
        }
        container.innerHTML = `<ul>${pages}</ul>`;
        // events for the buttons
        mainContainer.querySelectorAll('.pages li button').forEach(button => {
            button.addEventListener('click', e => {
                this._pagination.actual = parseInt(e.target.getAttribute('data-page'), 10);
                this._pagination.pointer = (this._pagination.actual - 1) * this._pagination.noItemsPerPage;
                this.renderRows(mainContainer);
                this.renderPagesButtons(container, mainContainer);
            });
        });
    }
    renderHeaderButtons(container, mainContainer) {
        let html = '';
        const { showHeaderButtons, headerButtons } = this._data.settings;
        container.innerHTML = '';
        if (showHeaderButtons) {
            headerButtons.forEach(button => {
                html += `<li><button id="${button.id}">${button.text}</button></li>`;
            });
            container.innerHTML = html;
            headerButtons.forEach(button => {
                var _a;
                (_a = document.querySelector('#' + button.id)) === null || _a === void 0 ? void 0 : _a.addEventListener('click', button.click);
            });
        }
    }
    createHTML(container) {
        var _a;
        container.innerHTML = `
        <div class="datatable-container">
            <div class="header-tools">
                <div class="tools">
                    <ul id="header-buttons-container">
                    </ul>
                </div>
                ${((_a = this._data.settings) === null || _a === void 0 ? void 0 : _a.showSearch) ? `<div class="search">
                <input type="text" class="search-input" placeholder="Buscar...">
            </div>` : ''}
            </div>
            <table class="datatable">
                <thead>
                    <tr>
                    </tr>
                </thead>
                <tbody>
                </tbody>
            </table>
            <div class="footer-tools">
                <div class="list-items">
                    Mostrar
                    <select name="n-entries" id="n-enties" class="n-entries">
                        <option value="5">5</option>
                        <option value="10">10</option>
                        <!-- <option value="15">15</option> -->
                    </select>
                    registros
                </div>
                <div class="pages">
                </div>
            </div>
        </div>
        `;
    }
    makeTable() {
        var _a;
        const mainContainer = document.createElement('div');
        const containerId = this._selector.replace(/^#/, '');
        mainContainer.setAttribute('id', containerId);
        (_a = document.querySelector(this._selector)) === null || _a === void 0 ? void 0 : _a.replaceWith(mainContainer);
        this.createHTML(mainContainer);
        const pagesContainer = mainContainer.querySelector('.footer-tools .pages');
        const entriesSelect = mainContainer.querySelector('#n-enties');
        if (entriesSelect) {
            entriesSelect.value = String(this._data.settings.numberOfEntries);
        }
        // render headers
        this._data.headers.forEach((header) => {
            mainContainer.querySelector('thead tr').innerHTML += `<th>${header}</th>`;
        });
        // evento para los headers
        const columnOffset = this._data.settings.showCheckboxes ? 1 : 0;
        mainContainer.querySelectorAll('th').forEach((header, i) => {
            header.addEventListener('click', e => {
                const index = i;
                const valueIndex = index - columnOffset;
                if (e.target.textContent == '' || valueIndex < 0)
                    return false;
                if (this._data.sorted === index) {
                    this._data.reversed = !this._data.reversed;
                }
                else {
                    this._data.reversed = false;
                }
                this.sort(valueIndex);
                mainContainer
                    .querySelectorAll('.datatable-container .datatable th')
                    .forEach(headerEl => {
                    headerEl.classList.remove('header-sorted');
                });
                mainContainer
                    .querySelectorAll('.datatable-container .datatable th')[index]
                    .classList
                    .add('header-sorted');
                this._data.sorted = index;
                this._pagination.initPagination(this._data.copy.length, this._data.settings.numberOfEntries);
                this.renderRows(mainContainer);
                this.renderPagesButtons(pagesContainer, mainContainer);
            });
        });
        this._pagination.initPagination(this._data.copy.length, this._data.settings.numberOfEntries);
        this.renderRows(mainContainer);
        this.renderPagesButtons(pagesContainer, mainContainer);
        const headerButtonsContainer = mainContainer.querySelector('#header-buttons-container');
        this.renderHeaderButtons(headerButtonsContainer, mainContainer);
        if (this._data.settings.showSearch) {
            mainContainer.querySelector('.search-input').addEventListener('input', e => {
                const query = e.target.value.trim().toLowerCase();
                if (query === '') {
                    this._data.copy = [...this._data.items];
                    this._pagination.initPagination(this._data.copy.length, this._data.settings.numberOfEntries);
                    this.renderRows(mainContainer);
                    this.renderPagesButtons(pagesContainer, mainContainer);
                    return;
                }
                this.search(e, query);
                this._pagination.initPagination(this._data.copy.length, this._data.settings.numberOfEntries);
                this.renderRows(mainContainer);
                this.renderPagesButtons(pagesContainer, mainContainer);
            });
        }
        // event for list of entries
        entriesSelect.addEventListener('change', e => {
            const numberOfEntries = parseInt(e.target.value, 10);
            this._data.settings.numberOfEntries = numberOfEntries;
            this._pagination.initPagination(this._data.copy.length, this._data.settings.numberOfEntries);
            this.renderRows(mainContainer);
            this.renderPagesButtons(pagesContainer, mainContainer);
        });
    }
    sort(index) {
        this._data.copy = this._data.copy.sort((a, b) => {
            const itemA = (a.values[index] || '').trim();
            const itemB = (b.values[index] || '').trim();
            const comparison = itemA.localeCompare(itemB, 'es', {
                numeric: true,
                sensitivity: 'base'
            });
            return this._data.reversed ? -comparison : comparison;
        });
    }
    onChangeEntries(e) {
    }
    search(e, query) {
        let res = [];
        this._data.copy = [...this._data.items];
        //find the match
        for (let i = 0; i < this._data.copy.length; i++) {
            const { id, values } = this._data.copy[i];
            const row = values;
            for (let j = 0; j < row.length; j++) {
                const cell = row[j];
                if (cell.toLowerCase().indexOf(query) >= 0) {
                    res.push({ id: id, values: row });
                    break;
                }
            }
        }
        this._data.copy = [...res];
    }
    generateUUID() {
        return (Date.now() * Math.floor(Math.random() * 100000)).toString();
    }
    getItem(id) {
        const res = this._data.items.filter(item => item.id == id);
        return res[0];
    }
    removeSelected(id) {
        const res = this._data.selected.filter(item => item.id != id);
        this._data.selected = [...res];
    }
    getSelected() {
        return this._data.selected;
    }
    isChecked(id) {
        const items = this._data.selected;
        let res = false;
        //console.log("items", items.length);
        if (items.length == 0)
            return false;
        items.forEach(item => {
            console.log(item.id, id);
            if (item.id == id)
                res = true;
        });
        return res;
    }
}
