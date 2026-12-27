import {createRequire} from 'node:module'; const require=createRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/vscode-jsonrpc/lib/common/is.js
var require_is = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/is.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.boolean = boolean;
    exports.string = string;
    exports.number = number;
    exports.error = error;
    exports.func = func;
    exports.array = array;
    exports.stringArray = stringArray;
    function boolean(value) {
      return value === true || value === false;
    }
    function string(value) {
      return typeof value === "string" || value instanceof String;
    }
    function number(value) {
      return typeof value === "number" || value instanceof Number;
    }
    function error(value) {
      return value instanceof Error;
    }
    function func(value) {
      return typeof value === "function";
    }
    function array(value) {
      return Array.isArray(value);
    }
    function stringArray(value) {
      return array(value) && value.every((elem) => string(elem));
    }
  }
});

// node_modules/vscode-jsonrpc/lib/common/messages.js
var require_messages = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/messages.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    }));
    var __setModuleDefault = exports && exports.__setModuleDefault || (Object.create ? (function(o, v) {
      Object.defineProperty(o, "default", { enumerable: true, value: v });
    }) : function(o, v) {
      o["default"] = v;
    });
    var __importStar = exports && exports.__importStar || /* @__PURE__ */ (function() {
      var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function(o2) {
          var ar = [];
          for (var k in o2) if (Object.prototype.hasOwnProperty.call(o2, k)) ar[ar.length] = k;
          return ar;
        };
        return ownKeys(o);
      };
      return function(mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) {
          for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        }
        __setModuleDefault(result, mod);
        return result;
      };
    })();
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Message = exports.NotificationType9 = exports.NotificationType8 = exports.NotificationType7 = exports.NotificationType6 = exports.NotificationType5 = exports.NotificationType4 = exports.NotificationType3 = exports.NotificationType2 = exports.NotificationType1 = exports.NotificationType0 = exports.NotificationType = exports.RequestType9 = exports.RequestType8 = exports.RequestType7 = exports.RequestType6 = exports.RequestType5 = exports.RequestType4 = exports.RequestType3 = exports.RequestType2 = exports.RequestType1 = exports.RequestType = exports.RequestType0 = exports.AbstractMessageSignature = exports.ParameterStructures = exports.ResponseError = exports.ErrorCodes = void 0;
    var is = __importStar(require_is());
    var ErrorCodes;
    (function(ErrorCodes2) {
      ErrorCodes2.ParseError = -32700;
      ErrorCodes2.InvalidRequest = -32600;
      ErrorCodes2.MethodNotFound = -32601;
      ErrorCodes2.InvalidParams = -32602;
      ErrorCodes2.InternalError = -32603;
      ErrorCodes2.jsonrpcReservedErrorRangeStart = -32099;
      ErrorCodes2.serverErrorStart = -32099;
      ErrorCodes2.MessageWriteError = -32099;
      ErrorCodes2.MessageReadError = -32098;
      ErrorCodes2.PendingResponseRejected = -32097;
      ErrorCodes2.ConnectionInactive = -32096;
      ErrorCodes2.ServerNotInitialized = -32002;
      ErrorCodes2.UnknownErrorCode = -32001;
      ErrorCodes2.jsonrpcReservedErrorRangeEnd = -32e3;
      ErrorCodes2.serverErrorEnd = -32e3;
    })(ErrorCodes || (exports.ErrorCodes = ErrorCodes = {}));
    var ResponseError = class _ResponseError extends Error {
      code;
      data;
      constructor(code, message, data) {
        super(message);
        this.code = is.number(code) ? code : ErrorCodes.UnknownErrorCode;
        this.data = data;
        Object.setPrototypeOf(this, _ResponseError.prototype);
      }
      toJson() {
        const result = {
          code: this.code,
          message: this.message
        };
        if (this.data !== void 0) {
          result.data = this.data;
        }
        return result;
      }
    };
    exports.ResponseError = ResponseError;
    var ParameterStructures = class _ParameterStructures {
      kind;
      /**
       * The parameter structure is automatically inferred on the number of parameters
       * and the parameter type in case of a single param.
       */
      static auto = new _ParameterStructures("auto");
      /**
       * Forces `byPosition` parameter structure. This is useful if you have a single
       * parameter which has a literal type.
       */
      static byPosition = new _ParameterStructures("byPosition");
      /**
       * Forces `byName` parameter structure. This is only useful when having a single
       * parameter. The library will report errors if used with a different number of
       * parameters.
       */
      static byName = new _ParameterStructures("byName");
      constructor(kind) {
        this.kind = kind;
      }
      static is(value) {
        return value === _ParameterStructures.auto || value === _ParameterStructures.byName || value === _ParameterStructures.byPosition;
      }
      toString() {
        return this.kind;
      }
    };
    exports.ParameterStructures = ParameterStructures;
    var AbstractMessageSignature = class {
      method;
      numberOfParams;
      constructor(method, numberOfParams) {
        this.method = method;
        this.numberOfParams = numberOfParams;
      }
      get parameterStructures() {
        return ParameterStructures.auto;
      }
    };
    exports.AbstractMessageSignature = AbstractMessageSignature;
    var RequestType0 = class extends AbstractMessageSignature {
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method) {
        super(method, 0);
      }
    };
    exports.RequestType0 = RequestType0;
    var RequestType = class extends AbstractMessageSignature {
      _parameterStructures;
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method, _parameterStructures = ParameterStructures.auto) {
        super(method, 1);
        this._parameterStructures = _parameterStructures;
      }
      get parameterStructures() {
        return this._parameterStructures;
      }
    };
    exports.RequestType = RequestType;
    var RequestType1 = class extends AbstractMessageSignature {
      _parameterStructures;
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method, _parameterStructures = ParameterStructures.auto) {
        super(method, 1);
        this._parameterStructures = _parameterStructures;
      }
      get parameterStructures() {
        return this._parameterStructures;
      }
    };
    exports.RequestType1 = RequestType1;
    var RequestType2 = class extends AbstractMessageSignature {
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method) {
        super(method, 2);
      }
    };
    exports.RequestType2 = RequestType2;
    var RequestType3 = class extends AbstractMessageSignature {
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method) {
        super(method, 3);
      }
    };
    exports.RequestType3 = RequestType3;
    var RequestType4 = class extends AbstractMessageSignature {
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method) {
        super(method, 4);
      }
    };
    exports.RequestType4 = RequestType4;
    var RequestType5 = class extends AbstractMessageSignature {
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method) {
        super(method, 5);
      }
    };
    exports.RequestType5 = RequestType5;
    var RequestType6 = class extends AbstractMessageSignature {
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method) {
        super(method, 6);
      }
    };
    exports.RequestType6 = RequestType6;
    var RequestType7 = class extends AbstractMessageSignature {
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method) {
        super(method, 7);
      }
    };
    exports.RequestType7 = RequestType7;
    var RequestType8 = class extends AbstractMessageSignature {
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method) {
        super(method, 8);
      }
    };
    exports.RequestType8 = RequestType8;
    var RequestType9 = class extends AbstractMessageSignature {
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method) {
        super(method, 9);
      }
    };
    exports.RequestType9 = RequestType9;
    var NotificationType = class extends AbstractMessageSignature {
      _parameterStructures;
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method, _parameterStructures = ParameterStructures.auto) {
        super(method, 1);
        this._parameterStructures = _parameterStructures;
      }
      get parameterStructures() {
        return this._parameterStructures;
      }
    };
    exports.NotificationType = NotificationType;
    var NotificationType0 = class extends AbstractMessageSignature {
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method) {
        super(method, 0);
      }
    };
    exports.NotificationType0 = NotificationType0;
    var NotificationType1 = class extends AbstractMessageSignature {
      _parameterStructures;
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method, _parameterStructures = ParameterStructures.auto) {
        super(method, 1);
        this._parameterStructures = _parameterStructures;
      }
      get parameterStructures() {
        return this._parameterStructures;
      }
    };
    exports.NotificationType1 = NotificationType1;
    var NotificationType2 = class extends AbstractMessageSignature {
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method) {
        super(method, 2);
      }
    };
    exports.NotificationType2 = NotificationType2;
    var NotificationType3 = class extends AbstractMessageSignature {
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method) {
        super(method, 3);
      }
    };
    exports.NotificationType3 = NotificationType3;
    var NotificationType4 = class extends AbstractMessageSignature {
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method) {
        super(method, 4);
      }
    };
    exports.NotificationType4 = NotificationType4;
    var NotificationType5 = class extends AbstractMessageSignature {
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method) {
        super(method, 5);
      }
    };
    exports.NotificationType5 = NotificationType5;
    var NotificationType6 = class extends AbstractMessageSignature {
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method) {
        super(method, 6);
      }
    };
    exports.NotificationType6 = NotificationType6;
    var NotificationType7 = class extends AbstractMessageSignature {
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method) {
        super(method, 7);
      }
    };
    exports.NotificationType7 = NotificationType7;
    var NotificationType8 = class extends AbstractMessageSignature {
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method) {
        super(method, 8);
      }
    };
    exports.NotificationType8 = NotificationType8;
    var NotificationType9 = class extends AbstractMessageSignature {
      /**
       * Clients must not use this property. It is here to ensure correct typing.
       */
      _;
      constructor(method) {
        super(method, 9);
      }
    };
    exports.NotificationType9 = NotificationType9;
    var Message;
    (function(Message2) {
      function isRequest(message) {
        const candidate = message;
        return candidate && is.string(candidate.method) && (is.string(candidate.id) || is.number(candidate.id));
      }
      Message2.isRequest = isRequest;
      function isNotification(message) {
        const candidate = message;
        return candidate && is.string(candidate.method) && message.id === void 0;
      }
      Message2.isNotification = isNotification;
      function isResponse(message) {
        const candidate = message;
        return candidate && (candidate.result !== void 0 || !!candidate.error) && (is.string(candidate.id) || is.number(candidate.id) || candidate.id === null);
      }
      Message2.isResponse = isResponse;
    })(Message || (exports.Message = Message = {}));
  }
});

// node_modules/vscode-jsonrpc/lib/common/linkedMap.js
var require_linkedMap = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/linkedMap.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.LRUCache = exports.LinkedMap = exports.Touch = void 0;
    var Touch;
    (function(Touch2) {
      Touch2.None = 0;
      Touch2.First = 1;
      Touch2.AsOld = Touch2.First;
      Touch2.Last = 2;
      Touch2.AsNew = Touch2.Last;
    })(Touch || (exports.Touch = Touch = {}));
    var LinkedMap = class {
      [Symbol.toStringTag] = "LinkedMap";
      _map;
      _head;
      _tail;
      _size;
      _state;
      constructor() {
        this._map = /* @__PURE__ */ new Map();
        this._head = void 0;
        this._tail = void 0;
        this._size = 0;
        this._state = 0;
      }
      clear() {
        this._map.clear();
        this._head = void 0;
        this._tail = void 0;
        this._size = 0;
        this._state++;
      }
      isEmpty() {
        return !this._head && !this._tail;
      }
      get size() {
        return this._size;
      }
      get first() {
        return this._head?.value;
      }
      get last() {
        return this._tail?.value;
      }
      before(key) {
        const item = this._map.get(key);
        return item ? item.previous?.value : void 0;
      }
      after(key) {
        const item = this._map.get(key);
        return item ? item.next?.value : void 0;
      }
      has(key) {
        return this._map.has(key);
      }
      get(key, touch = Touch.None) {
        const item = this._map.get(key);
        if (!item) {
          return void 0;
        }
        if (touch !== Touch.None) {
          this.touch(item, touch);
        }
        return item.value;
      }
      set(key, value, touch = Touch.None) {
        let item = this._map.get(key);
        if (item) {
          item.value = value;
          if (touch !== Touch.None) {
            this.touch(item, touch);
          }
        } else {
          item = { key, value, next: void 0, previous: void 0 };
          switch (touch) {
            case Touch.None:
              this.addItemLast(item);
              break;
            case Touch.First:
              this.addItemFirst(item);
              break;
            case Touch.Last:
              this.addItemLast(item);
              break;
            default:
              this.addItemLast(item);
              break;
          }
          this._map.set(key, item);
          this._size++;
        }
        return this;
      }
      delete(key) {
        const existed = this._map.has(key);
        this.remove(key);
        return existed;
      }
      remove(key) {
        const item = this._map.get(key);
        if (!item) {
          return void 0;
        }
        this._map.delete(key);
        this.removeItem(item);
        this._size--;
        return item.value;
      }
      shift() {
        if (!this._head && !this._tail) {
          return void 0;
        }
        if (!this._head || !this._tail) {
          throw new Error("Invalid list");
        }
        const item = this._head;
        this._map.delete(item.key);
        this.removeItem(item);
        this._size--;
        return item.value;
      }
      forEach(callbackfn, thisArg) {
        const state = this._state;
        let current = this._head;
        while (current) {
          if (thisArg) {
            callbackfn.bind(thisArg)(current.value, current.key, this);
          } else {
            callbackfn(current.value, current.key, this);
          }
          if (this._state !== state) {
            throw new Error(`LinkedMap got modified during iteration.`);
          }
          current = current.next;
        }
      }
      keys() {
        const state = this._state;
        let current = this._head;
        const iterator = {
          [Symbol.iterator]: () => {
            return iterator;
          },
          next: () => {
            if (this._state !== state) {
              throw new Error(`LinkedMap got modified during iteration.`);
            }
            if (current) {
              const result = { value: current.key, done: false };
              current = current.next;
              return result;
            } else {
              return { value: void 0, done: true };
            }
          }
        };
        return iterator;
      }
      values() {
        const state = this._state;
        let current = this._head;
        const iterator = {
          [Symbol.iterator]: () => {
            return iterator;
          },
          next: () => {
            if (this._state !== state) {
              throw new Error(`LinkedMap got modified during iteration.`);
            }
            if (current) {
              const result = { value: current.value, done: false };
              current = current.next;
              return result;
            } else {
              return { value: void 0, done: true };
            }
          }
        };
        return iterator;
      }
      entries() {
        const state = this._state;
        let current = this._head;
        const iterator = {
          [Symbol.iterator]: () => {
            return iterator;
          },
          next: () => {
            if (this._state !== state) {
              throw new Error(`LinkedMap got modified during iteration.`);
            }
            if (current) {
              const result = { value: [current.key, current.value], done: false };
              current = current.next;
              return result;
            } else {
              return { value: void 0, done: true };
            }
          }
        };
        return iterator;
      }
      [Symbol.iterator]() {
        return this.entries();
      }
      trimOld(newSize) {
        if (newSize >= this.size) {
          return;
        }
        if (newSize === 0) {
          this.clear();
          return;
        }
        let current = this._head;
        let currentSize = this.size;
        while (current && currentSize > newSize) {
          this._map.delete(current.key);
          current = current.next;
          currentSize--;
        }
        this._head = current;
        this._size = currentSize;
        if (current) {
          current.previous = void 0;
        }
        this._state++;
      }
      addItemFirst(item) {
        if (!this._head && !this._tail) {
          this._tail = item;
        } else if (!this._head) {
          throw new Error("Invalid list");
        } else {
          item.next = this._head;
          this._head.previous = item;
        }
        this._head = item;
        this._state++;
      }
      addItemLast(item) {
        if (!this._head && !this._tail) {
          this._head = item;
        } else if (!this._tail) {
          throw new Error("Invalid list");
        } else {
          item.previous = this._tail;
          this._tail.next = item;
        }
        this._tail = item;
        this._state++;
      }
      removeItem(item) {
        if (item === this._head && item === this._tail) {
          this._head = void 0;
          this._tail = void 0;
        } else if (item === this._head) {
          if (!item.next) {
            throw new Error("Invalid list");
          }
          item.next.previous = void 0;
          this._head = item.next;
        } else if (item === this._tail) {
          if (!item.previous) {
            throw new Error("Invalid list");
          }
          item.previous.next = void 0;
          this._tail = item.previous;
        } else {
          const next = item.next;
          const previous = item.previous;
          if (!next || !previous) {
            throw new Error("Invalid list");
          }
          next.previous = previous;
          previous.next = next;
        }
        item.next = void 0;
        item.previous = void 0;
        this._state++;
      }
      touch(item, touch) {
        if (!this._head || !this._tail) {
          throw new Error("Invalid list");
        }
        if (touch !== Touch.First && touch !== Touch.Last) {
          return;
        }
        if (touch === Touch.First) {
          if (item === this._head) {
            return;
          }
          const next = item.next;
          const previous = item.previous;
          if (item === this._tail) {
            previous.next = void 0;
            this._tail = previous;
          } else {
            next.previous = previous;
            previous.next = next;
          }
          item.previous = void 0;
          item.next = this._head;
          this._head.previous = item;
          this._head = item;
          this._state++;
        } else if (touch === Touch.Last) {
          if (item === this._tail) {
            return;
          }
          const next = item.next;
          const previous = item.previous;
          if (item === this._head) {
            next.previous = void 0;
            this._head = next;
          } else {
            next.previous = previous;
            previous.next = next;
          }
          item.next = void 0;
          item.previous = this._tail;
          this._tail.next = item;
          this._tail = item;
          this._state++;
        }
      }
      toJSON() {
        const data = [];
        this.forEach((value, key) => {
          data.push([key, value]);
        });
        return data;
      }
      fromJSON(data) {
        this.clear();
        for (const [key, value] of data) {
          this.set(key, value);
        }
      }
    };
    exports.LinkedMap = LinkedMap;
    var LRUCache = class extends LinkedMap {
      _limit;
      _ratio;
      constructor(limit, ratio = 1) {
        super();
        this._limit = limit;
        this._ratio = Math.min(Math.max(0, ratio), 1);
      }
      get limit() {
        return this._limit;
      }
      set limit(limit) {
        this._limit = limit;
        this.checkTrim();
      }
      get ratio() {
        return this._ratio;
      }
      set ratio(ratio) {
        this._ratio = Math.min(Math.max(0, ratio), 1);
        this.checkTrim();
      }
      get(key, touch = Touch.AsNew) {
        return super.get(key, touch);
      }
      peek(key) {
        return super.get(key, Touch.None);
      }
      set(key, value) {
        super.set(key, value, Touch.Last);
        this.checkTrim();
        return this;
      }
      checkTrim() {
        if (this.size > this._limit) {
          this.trimOld(Math.round(this._limit * this._ratio));
        }
      }
    };
    exports.LRUCache = LRUCache;
  }
});

// node_modules/vscode-jsonrpc/lib/common/disposable.js
var require_disposable = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/disposable.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Disposable = void 0;
    var Disposable;
    (function(Disposable2) {
      function create(func) {
        return {
          dispose: func
        };
      }
      Disposable2.create = create;
    })(Disposable || (exports.Disposable = Disposable = {}));
  }
});

// node_modules/vscode-jsonrpc/lib/common/ral.js
var require_ral = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/ral.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var _ral;
    function RAL() {
      if (_ral === void 0) {
        throw new Error(`No runtime abstraction layer installed`);
      }
      return _ral;
    }
    (function(RAL2) {
      function install(ral) {
        if (ral === void 0) {
          throw new Error(`No runtime abstraction layer provided`);
        }
        _ral = ral;
      }
      RAL2.install = install;
    })(RAL || (RAL = {}));
    exports.default = RAL;
  }
});

// node_modules/vscode-jsonrpc/lib/common/events.js
var require_events = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/events.js"(exports) {
    "use strict";
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Emitter = exports.Event = void 0;
    var ral_1 = __importDefault(require_ral());
    var Event;
    (function(Event2) {
      const _disposable = { dispose() {
      } };
      Event2.None = function() {
        return _disposable;
      };
    })(Event || (exports.Event = Event = {}));
    var CallbackList = class {
      _callbacks;
      _contexts;
      add(callback, context = null, bucket) {
        if (!this._callbacks) {
          this._callbacks = [];
          this._contexts = [];
        }
        this._callbacks.push(callback);
        this._contexts.push(context);
        if (Array.isArray(bucket)) {
          bucket.push({ dispose: () => this.remove(callback, context) });
        }
      }
      remove(callback, context = null) {
        if (!this._callbacks) {
          return;
        }
        let foundCallbackWithDifferentContext = false;
        for (let i = 0, len = this._callbacks.length; i < len; i++) {
          if (this._callbacks[i] === callback) {
            if (this._contexts[i] === context) {
              this._callbacks.splice(i, 1);
              this._contexts.splice(i, 1);
              return;
            } else {
              foundCallbackWithDifferentContext = true;
            }
          }
        }
        if (foundCallbackWithDifferentContext) {
          throw new Error("When adding a listener with a context, you should remove it with the same context");
        }
      }
      invoke(...args) {
        if (!this._callbacks) {
          return [];
        }
        const ret = [], callbacks = this._callbacks.slice(0), contexts = this._contexts.slice(0);
        for (let i = 0, len = callbacks.length; i < len; i++) {
          try {
            ret.push(callbacks[i].apply(contexts[i], args));
          } catch (e) {
            (0, ral_1.default)().console.error(e);
          }
        }
        return ret;
      }
      isEmpty() {
        return !this._callbacks || this._callbacks.length === 0;
      }
      dispose() {
        this._callbacks = void 0;
        this._contexts = void 0;
      }
    };
    var Emitter = class _Emitter {
      _options;
      static _noop = function() {
      };
      _event;
      _callbacks;
      constructor(_options) {
        this._options = _options;
      }
      /**
       * For the public to allow to subscribe
       * to events from this Emitter
       */
      get event() {
        if (!this._event) {
          this._event = (listener, thisArgs, disposables) => {
            if (!this._callbacks) {
              this._callbacks = new CallbackList();
            }
            if (this._options && this._options.onFirstListenerAdd && this._callbacks.isEmpty()) {
              this._options.onFirstListenerAdd(this);
            }
            this._callbacks.add(listener, thisArgs);
            const result = {
              dispose: () => {
                if (!this._callbacks) {
                  return;
                }
                this._callbacks.remove(listener, thisArgs);
                result.dispose = _Emitter._noop;
                if (this._options && this._options.onLastListenerRemove && this._callbacks.isEmpty()) {
                  this._options.onLastListenerRemove(this);
                }
              }
            };
            if (Array.isArray(disposables)) {
              disposables.push(result);
            }
            return result;
          };
        }
        return this._event;
      }
      /**
       * To be kept private to fire an event to
       * subscribers
       */
      fire(event) {
        if (this._callbacks) {
          this._callbacks.invoke.call(this._callbacks, event);
        }
      }
      dispose() {
        if (this._callbacks) {
          this._callbacks.dispose();
          this._callbacks = void 0;
        }
      }
    };
    exports.Emitter = Emitter;
  }
});

// node_modules/vscode-jsonrpc/lib/common/cancellation.js
var require_cancellation = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/cancellation.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    }));
    var __setModuleDefault = exports && exports.__setModuleDefault || (Object.create ? (function(o, v) {
      Object.defineProperty(o, "default", { enumerable: true, value: v });
    }) : function(o, v) {
      o["default"] = v;
    });
    var __importStar = exports && exports.__importStar || /* @__PURE__ */ (function() {
      var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function(o2) {
          var ar = [];
          for (var k in o2) if (Object.prototype.hasOwnProperty.call(o2, k)) ar[ar.length] = k;
          return ar;
        };
        return ownKeys(o);
      };
      return function(mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) {
          for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        }
        __setModuleDefault(result, mod);
        return result;
      };
    })();
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.CancellationTokenSource = exports.CancellationToken = void 0;
    var ral_1 = __importDefault(require_ral());
    var Is = __importStar(require_is());
    var events_1 = require_events();
    var CancellationToken;
    (function(CancellationToken2) {
      CancellationToken2.None = Object.freeze({
        isCancellationRequested: false,
        onCancellationRequested: events_1.Event.None
      });
      CancellationToken2.Cancelled = Object.freeze({
        isCancellationRequested: true,
        onCancellationRequested: events_1.Event.None
      });
      function is(value) {
        const candidate = value;
        return candidate && (candidate === CancellationToken2.None || candidate === CancellationToken2.Cancelled || Is.boolean(candidate.isCancellationRequested) && !!candidate.onCancellationRequested);
      }
      CancellationToken2.is = is;
    })(CancellationToken || (exports.CancellationToken = CancellationToken = {}));
    var shortcutEvent = Object.freeze(function(callback, context) {
      const handle = (0, ral_1.default)().timer.setTimeout(callback.bind(context), 0);
      return { dispose() {
        handle.dispose();
      } };
    });
    var MutableToken = class {
      _isCancelled = false;
      _emitter;
      cancel() {
        if (!this._isCancelled) {
          this._isCancelled = true;
          if (this._emitter) {
            this._emitter.fire(void 0);
            this.dispose();
          }
        }
      }
      get isCancellationRequested() {
        return this._isCancelled;
      }
      get onCancellationRequested() {
        if (this._isCancelled) {
          return shortcutEvent;
        }
        if (!this._emitter) {
          this._emitter = new events_1.Emitter();
        }
        return this._emitter.event;
      }
      dispose() {
        if (this._emitter) {
          this._emitter.dispose();
          this._emitter = void 0;
        }
      }
    };
    var CancellationTokenSource2 = class {
      _token;
      get token() {
        if (!this._token) {
          this._token = new MutableToken();
        }
        return this._token;
      }
      cancel() {
        if (!this._token) {
          this._token = CancellationToken.Cancelled;
        } else if (this._token instanceof MutableToken) {
          this._token.cancel();
        }
      }
      dispose() {
        if (!this._token) {
          this._token = CancellationToken.None;
        } else if (this._token instanceof MutableToken) {
          this._token.dispose();
        }
      }
    };
    exports.CancellationTokenSource = CancellationTokenSource2;
  }
});

// node_modules/vscode-jsonrpc/lib/common/sharedArrayCancellation.js
var require_sharedArrayCancellation = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/sharedArrayCancellation.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.SharedArrayReceiverStrategy = exports.SharedArraySenderStrategy = void 0;
    var cancellation_1 = require_cancellation();
    var CancellationState;
    (function(CancellationState2) {
      CancellationState2.Continue = 0;
      CancellationState2.Cancelled = 1;
    })(CancellationState || (CancellationState = {}));
    var SharedArraySenderStrategy = class {
      buffers;
      constructor() {
        this.buffers = /* @__PURE__ */ new Map();
      }
      enableCancellation(request) {
        if (request.id === null) {
          return;
        }
        const buffer = new SharedArrayBuffer(4);
        const data = new Int32Array(buffer, 0, 1);
        data[0] = CancellationState.Continue;
        this.buffers.set(request.id, buffer);
        request.$cancellationData = buffer;
      }
      async sendCancellation(_conn, id) {
        const buffer = this.buffers.get(id);
        if (buffer === void 0) {
          return;
        }
        const data = new Int32Array(buffer, 0, 1);
        Atomics.store(data, 0, CancellationState.Cancelled);
      }
      cleanup(id) {
        this.buffers.delete(id);
      }
      dispose() {
        this.buffers.clear();
      }
    };
    exports.SharedArraySenderStrategy = SharedArraySenderStrategy;
    var SharedArrayBufferCancellationToken = class {
      data;
      constructor(buffer) {
        this.data = new Int32Array(buffer, 0, 1);
      }
      get isCancellationRequested() {
        return Atomics.load(this.data, 0) === CancellationState.Cancelled;
      }
      get onCancellationRequested() {
        throw new Error(`Cancellation over SharedArrayBuffer doesn't support cancellation events`);
      }
    };
    var SharedArrayBufferCancellationTokenSource = class {
      token;
      constructor(buffer) {
        this.token = new SharedArrayBufferCancellationToken(buffer);
      }
      cancel() {
      }
      dispose() {
      }
    };
    var SharedArrayReceiverStrategy = class {
      kind = "request";
      createCancellationTokenSource(request) {
        const buffer = request.$cancellationData;
        if (buffer === void 0) {
          return new cancellation_1.CancellationTokenSource();
        }
        return new SharedArrayBufferCancellationTokenSource(buffer);
      }
    };
    exports.SharedArrayReceiverStrategy = SharedArrayReceiverStrategy;
  }
});

// node_modules/vscode-jsonrpc/lib/common/semaphore.js
var require_semaphore = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/semaphore.js"(exports) {
    "use strict";
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Semaphore = void 0;
    var ral_1 = __importDefault(require_ral());
    var Semaphore = class {
      _capacity;
      _active;
      _waiting;
      constructor(capacity = 1) {
        if (capacity <= 0) {
          throw new Error("Capacity must be greater than 0");
        }
        this._capacity = capacity;
        this._active = 0;
        this._waiting = [];
      }
      lock(thunk) {
        return new Promise((resolve, reject) => {
          this._waiting.push({ thunk, resolve, reject });
          this.runNext();
        });
      }
      get active() {
        return this._active;
      }
      runNext() {
        if (this._waiting.length === 0 || this._active === this._capacity) {
          return;
        }
        (0, ral_1.default)().timer.setImmediate(() => this.doRunNext());
      }
      doRunNext() {
        if (this._waiting.length === 0 || this._active === this._capacity) {
          return;
        }
        const next = this._waiting.shift();
        this._active++;
        if (this._active > this._capacity) {
          throw new Error(`Too many thunks active`);
        }
        try {
          Promise.resolve(next.thunk()).then((value) => {
            this._active--;
            next.resolve(value);
            this.runNext();
          }, (err) => {
            this._active--;
            next.reject(err);
            this.runNext();
          });
        } catch (err) {
          this._active--;
          next.reject(err);
          this.runNext();
        }
      }
    };
    exports.Semaphore = Semaphore;
  }
});

// node_modules/vscode-jsonrpc/lib/common/messageReader.js
var require_messageReader = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/messageReader.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    }));
    var __setModuleDefault = exports && exports.__setModuleDefault || (Object.create ? (function(o, v) {
      Object.defineProperty(o, "default", { enumerable: true, value: v });
    }) : function(o, v) {
      o["default"] = v;
    });
    var __importStar = exports && exports.__importStar || /* @__PURE__ */ (function() {
      var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function(o2) {
          var ar = [];
          for (var k in o2) if (Object.prototype.hasOwnProperty.call(o2, k)) ar[ar.length] = k;
          return ar;
        };
        return ownKeys(o);
      };
      return function(mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) {
          for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        }
        __setModuleDefault(result, mod);
        return result;
      };
    })();
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ReadableStreamMessageReader = exports.AbstractMessageReader = exports.MessageReader = void 0;
    var ral_1 = __importDefault(require_ral());
    var Is = __importStar(require_is());
    var events_1 = require_events();
    var semaphore_1 = require_semaphore();
    var MessageReader;
    (function(MessageReader2) {
      function is(value) {
        const candidate = value;
        return candidate && Is.func(candidate.listen) && Is.func(candidate.dispose) && Is.func(candidate.onError) && Is.func(candidate.onClose) && Is.func(candidate.onPartialMessage);
      }
      MessageReader2.is = is;
    })(MessageReader || (exports.MessageReader = MessageReader = {}));
    var AbstractMessageReader = class {
      errorEmitter;
      closeEmitter;
      partialMessageEmitter;
      constructor() {
        this.errorEmitter = new events_1.Emitter();
        this.closeEmitter = new events_1.Emitter();
        this.partialMessageEmitter = new events_1.Emitter();
      }
      dispose() {
        this.errorEmitter.dispose();
        this.closeEmitter.dispose();
        this.partialMessageEmitter.dispose();
      }
      get onError() {
        return this.errorEmitter.event;
      }
      fireError(error) {
        this.errorEmitter.fire(this.asError(error));
      }
      get onClose() {
        return this.closeEmitter.event;
      }
      fireClose() {
        this.closeEmitter.fire(void 0);
      }
      get onPartialMessage() {
        return this.partialMessageEmitter.event;
      }
      firePartialMessage(info) {
        this.partialMessageEmitter.fire(info);
      }
      asError(error) {
        if (error instanceof Error) {
          return error;
        } else {
          return new Error(`Reader received error. Reason: ${Is.string(error.message) ? error.message : "unknown"}`);
        }
      }
    };
    exports.AbstractMessageReader = AbstractMessageReader;
    var ResolvedMessageReaderOptions;
    (function(ResolvedMessageReaderOptions2) {
      function fromOptions(options) {
        let charset;
        let result;
        let contentDecoder;
        const contentDecoders = /* @__PURE__ */ new Map();
        let contentTypeDecoder;
        const contentTypeDecoders = /* @__PURE__ */ new Map();
        if (options === void 0 || typeof options === "string") {
          charset = options ?? "utf-8";
        } else {
          charset = options.charset ?? "utf-8";
          if (options.contentDecoder !== void 0) {
            contentDecoder = options.contentDecoder;
            contentDecoders.set(contentDecoder.name, contentDecoder);
          }
          if (options.contentDecoders !== void 0) {
            for (const decoder of options.contentDecoders) {
              contentDecoders.set(decoder.name, decoder);
            }
          }
          if (options.contentTypeDecoder !== void 0) {
            contentTypeDecoder = options.contentTypeDecoder;
            contentTypeDecoders.set(contentTypeDecoder.name, contentTypeDecoder);
          }
          if (options.contentTypeDecoders !== void 0) {
            for (const decoder of options.contentTypeDecoders) {
              contentTypeDecoders.set(decoder.name, decoder);
            }
          }
        }
        if (contentTypeDecoder === void 0) {
          contentTypeDecoder = (0, ral_1.default)().applicationJson.decoder;
          contentTypeDecoders.set(contentTypeDecoder.name, contentTypeDecoder);
        }
        return { charset, contentDecoder, contentDecoders, contentTypeDecoder, contentTypeDecoders };
      }
      ResolvedMessageReaderOptions2.fromOptions = fromOptions;
    })(ResolvedMessageReaderOptions || (ResolvedMessageReaderOptions = {}));
    var ReadableStreamMessageReader = class extends AbstractMessageReader {
      readable;
      options;
      callback;
      nextMessageLength;
      messageToken;
      buffer;
      partialMessageTimer;
      _partialMessageTimeout;
      readSemaphore;
      constructor(readable, options) {
        super();
        this.readable = readable;
        this.options = ResolvedMessageReaderOptions.fromOptions(options);
        this.buffer = (0, ral_1.default)().messageBuffer.create(this.options.charset);
        this._partialMessageTimeout = 1e4;
        this.nextMessageLength = -1;
        this.messageToken = 0;
        this.readSemaphore = new semaphore_1.Semaphore(1);
      }
      set partialMessageTimeout(timeout) {
        this._partialMessageTimeout = timeout;
      }
      get partialMessageTimeout() {
        return this._partialMessageTimeout;
      }
      listen(callback) {
        this.nextMessageLength = -1;
        this.messageToken = 0;
        this.partialMessageTimer = void 0;
        this.callback = callback;
        const result = this.readable.onData((data) => {
          this.onData(data);
        });
        this.readable.onError((error) => this.fireError(error));
        this.readable.onClose(() => this.fireClose());
        return result;
      }
      onData(data) {
        try {
          this.buffer.append(data);
          while (true) {
            if (this.nextMessageLength === -1) {
              const headers = this.buffer.tryReadHeaders(true);
              if (!headers) {
                return;
              }
              const contentLength = headers.get("content-length");
              if (!contentLength) {
                this.fireError(new Error(`Header must provide a Content-Length property.
${JSON.stringify(Object.fromEntries(headers))}`));
                return;
              }
              const length = parseInt(contentLength);
              if (isNaN(length)) {
                this.fireError(new Error(`Content-Length value must be a number. Got ${contentLength}`));
                return;
              }
              this.nextMessageLength = length;
            }
            const body = this.buffer.tryReadBody(this.nextMessageLength);
            if (body === void 0) {
              this.setPartialMessageTimer();
              return;
            }
            this.clearPartialMessageTimer();
            this.nextMessageLength = -1;
            this.readSemaphore.lock(async () => {
              const bytes = this.options.contentDecoder !== void 0 ? await this.options.contentDecoder.decode(body) : body;
              const message = await this.options.contentTypeDecoder.decode(bytes, this.options);
              this.callback(message);
            }).catch((error) => {
              this.fireError(error);
            });
          }
        } catch (error) {
          this.fireError(error);
        }
      }
      clearPartialMessageTimer() {
        if (this.partialMessageTimer) {
          this.partialMessageTimer.dispose();
          this.partialMessageTimer = void 0;
        }
      }
      setPartialMessageTimer() {
        this.clearPartialMessageTimer();
        if (this._partialMessageTimeout <= 0) {
          return;
        }
        this.partialMessageTimer = (0, ral_1.default)().timer.setTimeout((token, timeout) => {
          this.partialMessageTimer = void 0;
          if (token === this.messageToken) {
            this.firePartialMessage({ messageToken: token, waitingTime: timeout });
            this.setPartialMessageTimer();
          }
        }, this._partialMessageTimeout, this.messageToken, this._partialMessageTimeout);
      }
    };
    exports.ReadableStreamMessageReader = ReadableStreamMessageReader;
  }
});

// node_modules/vscode-jsonrpc/lib/common/messageWriter.js
var require_messageWriter = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/messageWriter.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    }));
    var __setModuleDefault = exports && exports.__setModuleDefault || (Object.create ? (function(o, v) {
      Object.defineProperty(o, "default", { enumerable: true, value: v });
    }) : function(o, v) {
      o["default"] = v;
    });
    var __importStar = exports && exports.__importStar || /* @__PURE__ */ (function() {
      var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function(o2) {
          var ar = [];
          for (var k in o2) if (Object.prototype.hasOwnProperty.call(o2, k)) ar[ar.length] = k;
          return ar;
        };
        return ownKeys(o);
      };
      return function(mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) {
          for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        }
        __setModuleDefault(result, mod);
        return result;
      };
    })();
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.WriteableStreamMessageWriter = exports.AbstractMessageWriter = exports.MessageWriter = void 0;
    var ral_1 = __importDefault(require_ral());
    var Is = __importStar(require_is());
    var semaphore_1 = require_semaphore();
    var events_1 = require_events();
    var ContentLength = "Content-Length: ";
    var CRLF = "\r\n";
    var MessageWriter;
    (function(MessageWriter2) {
      function is(value) {
        const candidate = value;
        return candidate && Is.func(candidate.dispose) && Is.func(candidate.onClose) && Is.func(candidate.onError) && Is.func(candidate.write);
      }
      MessageWriter2.is = is;
    })(MessageWriter || (exports.MessageWriter = MessageWriter = {}));
    var AbstractMessageWriter = class {
      errorEmitter;
      closeEmitter;
      constructor() {
        this.errorEmitter = new events_1.Emitter();
        this.closeEmitter = new events_1.Emitter();
      }
      dispose() {
        this.errorEmitter.dispose();
        this.closeEmitter.dispose();
      }
      get onError() {
        return this.errorEmitter.event;
      }
      fireError(error, message, count) {
        this.errorEmitter.fire([this.asError(error), message, count]);
      }
      get onClose() {
        return this.closeEmitter.event;
      }
      fireClose() {
        this.closeEmitter.fire(void 0);
      }
      asError(error) {
        if (error instanceof Error) {
          return error;
        } else {
          return new Error(`Writer received error. Reason: ${Is.string(error.message) ? error.message : "unknown"}`);
        }
      }
    };
    exports.AbstractMessageWriter = AbstractMessageWriter;
    var ResolvedMessageWriterOptions;
    (function(ResolvedMessageWriterOptions2) {
      function fromOptions(options) {
        if (options === void 0 || typeof options === "string") {
          return { charset: options ?? "utf-8", contentTypeEncoder: (0, ral_1.default)().applicationJson.encoder };
        } else {
          return { charset: options.charset ?? "utf-8", contentEncoder: options.contentEncoder, contentTypeEncoder: options.contentTypeEncoder ?? (0, ral_1.default)().applicationJson.encoder };
        }
      }
      ResolvedMessageWriterOptions2.fromOptions = fromOptions;
    })(ResolvedMessageWriterOptions || (ResolvedMessageWriterOptions = {}));
    var WriteableStreamMessageWriter = class extends AbstractMessageWriter {
      writable;
      options;
      errorCount;
      writeSemaphore;
      constructor(writable, options) {
        super();
        this.writable = writable;
        this.options = ResolvedMessageWriterOptions.fromOptions(options);
        this.errorCount = 0;
        this.writeSemaphore = new semaphore_1.Semaphore(1);
        this.writable.onError((error) => this.fireError(error));
        this.writable.onClose(() => this.fireClose());
      }
      async write(msg) {
        return this.writeSemaphore.lock(async () => {
          const payload = this.options.contentTypeEncoder.encode(msg, this.options).then((buffer) => {
            if (this.options.contentEncoder !== void 0) {
              return this.options.contentEncoder.encode(buffer);
            } else {
              return buffer;
            }
          });
          return payload.then((buffer) => {
            const headers = [];
            headers.push(ContentLength, buffer.byteLength.toString(), CRLF);
            headers.push(CRLF);
            return this.doWrite(msg, headers, buffer);
          }, (error) => {
            this.fireError(error);
            throw error;
          });
        });
      }
      async doWrite(msg, headers, data) {
        try {
          await this.writable.write(headers.join(""), "ascii");
          return this.writable.write(data);
        } catch (error) {
          this.handleError(error, msg);
          return Promise.reject(error);
        }
      }
      handleError(error, msg) {
        this.errorCount++;
        this.fireError(error, msg, this.errorCount);
      }
      end() {
        this.writable.end();
      }
    };
    exports.WriteableStreamMessageWriter = WriteableStreamMessageWriter;
  }
});

// node_modules/vscode-jsonrpc/lib/common/messageBuffer.js
var require_messageBuffer = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/messageBuffer.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.AbstractMessageBuffer = void 0;
    var CR = 13;
    var LF = 10;
    var CRLF = "\r\n";
    var AbstractMessageBuffer = class {
      _encoding;
      _chunks;
      _totalLength;
      constructor(encoding = "utf-8") {
        this._encoding = encoding;
        this._chunks = [];
        this._totalLength = 0;
      }
      get encoding() {
        return this._encoding;
      }
      append(chunk) {
        const toAppend = typeof chunk === "string" ? this.fromString(chunk, this._encoding) : chunk;
        this._chunks.push(toAppend);
        this._totalLength += toAppend.byteLength;
      }
      tryReadHeaders(lowerCaseKeys = false) {
        if (this._chunks.length === 0) {
          return void 0;
        }
        let state = 0;
        let chunkIndex = 0;
        let offset = 0;
        let chunkBytesRead = 0;
        row: while (chunkIndex < this._chunks.length) {
          const chunk = this._chunks[chunkIndex];
          offset = 0;
          while (offset < chunk.length) {
            const value = chunk[offset];
            switch (value) {
              case CR:
                switch (state) {
                  case 0:
                    state = 1;
                    break;
                  case 2:
                    state = 3;
                    break;
                  default:
                    state = 0;
                }
                break;
              case LF:
                switch (state) {
                  case 1:
                    state = 2;
                    break;
                  case 3:
                    state = 4;
                    offset++;
                    break row;
                  default:
                    state = 0;
                }
                break;
              default:
                state = 0;
            }
            offset++;
          }
          chunkBytesRead += chunk.byteLength;
          chunkIndex++;
        }
        if (state !== 4) {
          return void 0;
        }
        const buffer = this._read(chunkBytesRead + offset);
        const result = /* @__PURE__ */ new Map();
        const headers = this.toString(buffer, "ascii").split(CRLF);
        if (headers.length < 2) {
          return result;
        }
        for (let i = 0; i < headers.length - 2; i++) {
          const header = headers[i];
          const index = header.indexOf(":");
          if (index === -1) {
            throw new Error(`Message header must separate key and value using ':'
${header}`);
          }
          const key = header.substr(0, index);
          const value = header.substr(index + 1).trim();
          result.set(lowerCaseKeys ? key.toLowerCase() : key, value);
        }
        return result;
      }
      tryReadBody(length) {
        if (this._totalLength < length) {
          return void 0;
        }
        return this._read(length);
      }
      get numberOfBytes() {
        return this._totalLength;
      }
      _read(byteCount) {
        if (byteCount === 0) {
          return this.emptyBuffer();
        }
        if (byteCount > this._totalLength) {
          throw new Error(`Cannot read so many bytes!`);
        }
        if (this._chunks[0].byteLength === byteCount) {
          const chunk = this._chunks[0];
          this._chunks.shift();
          this._totalLength -= byteCount;
          return this.asNative(chunk);
        }
        if (this._chunks[0].byteLength > byteCount) {
          const chunk = this._chunks[0];
          const result2 = this.asNative(chunk, byteCount);
          this._chunks[0] = chunk.slice(byteCount);
          this._totalLength -= byteCount;
          return result2;
        }
        const result = this.allocNative(byteCount);
        let resultOffset = 0;
        const chunkIndex = 0;
        while (byteCount > 0) {
          const chunk = this._chunks[chunkIndex];
          if (chunk.byteLength > byteCount) {
            const chunkPart = chunk.slice(0, byteCount);
            result.set(chunkPart, resultOffset);
            resultOffset += byteCount;
            this._chunks[chunkIndex] = chunk.slice(byteCount);
            this._totalLength -= byteCount;
            byteCount -= byteCount;
          } else {
            result.set(chunk, resultOffset);
            resultOffset += chunk.byteLength;
            this._chunks.shift();
            this._totalLength -= chunk.byteLength;
            byteCount -= chunk.byteLength;
          }
        }
        return result;
      }
    };
    exports.AbstractMessageBuffer = AbstractMessageBuffer;
  }
});

// node_modules/vscode-jsonrpc/lib/common/connection.js
var require_connection = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/connection.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    }));
    var __setModuleDefault = exports && exports.__setModuleDefault || (Object.create ? (function(o, v) {
      Object.defineProperty(o, "default", { enumerable: true, value: v });
    }) : function(o, v) {
      o["default"] = v;
    });
    var __importStar = exports && exports.__importStar || /* @__PURE__ */ (function() {
      var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function(o2) {
          var ar = [];
          for (var k in o2) if (Object.prototype.hasOwnProperty.call(o2, k)) ar[ar.length] = k;
          return ar;
        };
        return ownKeys(o);
      };
      return function(mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) {
          for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        }
        __setModuleDefault(result, mod);
        return result;
      };
    })();
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ConnectionOptions = exports.MessageStrategy = exports.CancellationStrategy = exports.CancellationSenderStrategy = exports.CancellationReceiverStrategy = exports.RequestCancellationReceiverStrategy = exports.IdCancellationReceiverStrategy = exports.ConnectionStrategy = exports.ConnectionError = exports.ConnectionErrors = exports.LogTraceNotification = exports.SetTraceNotification = exports.TraceFormat = exports.TraceValues = exports.TraceValue = exports.Trace = exports.NullLogger = exports.ProgressType = exports.ProgressToken = void 0;
    exports.createMessageConnection = createMessageConnection3;
    var ral_1 = __importDefault(require_ral());
    var Is = __importStar(require_is());
    var messages_1 = require_messages();
    var linkedMap_1 = require_linkedMap();
    var events_1 = require_events();
    var cancellation_1 = require_cancellation();
    var CancelNotification;
    (function(CancelNotification2) {
      CancelNotification2.type = new messages_1.NotificationType("$/cancelRequest");
    })(CancelNotification || (CancelNotification = {}));
    var ProgressToken;
    (function(ProgressToken2) {
      function is(value) {
        return typeof value === "string" || typeof value === "number";
      }
      ProgressToken2.is = is;
    })(ProgressToken || (exports.ProgressToken = ProgressToken = {}));
    var ProgressNotification;
    (function(ProgressNotification2) {
      ProgressNotification2.type = new messages_1.NotificationType("$/progress");
    })(ProgressNotification || (ProgressNotification = {}));
    var ProgressType = class {
      /**
       * Clients must not use these properties. They are here to ensure correct typing.
       * in TypeScript
       */
      __;
      _pr;
      constructor() {
      }
    };
    exports.ProgressType = ProgressType;
    var StarRequestHandler;
    (function(StarRequestHandler2) {
      function is(value) {
        return Is.func(value);
      }
      StarRequestHandler2.is = is;
    })(StarRequestHandler || (StarRequestHandler = {}));
    exports.NullLogger = Object.freeze({
      error: () => {
      },
      warn: () => {
      },
      info: () => {
      },
      log: () => {
      }
    });
    var Trace;
    (function(Trace2) {
      Trace2[Trace2["Off"] = 0] = "Off";
      Trace2[Trace2["Messages"] = 1] = "Messages";
      Trace2[Trace2["Compact"] = 2] = "Compact";
      Trace2[Trace2["Verbose"] = 3] = "Verbose";
    })(Trace || (exports.Trace = Trace = {}));
    var TraceValue;
    (function(TraceValue2) {
      TraceValue2.Off = "off";
      TraceValue2.Messages = "messages";
      TraceValue2.Compact = "compact";
      TraceValue2.Verbose = "verbose";
    })(TraceValue || (exports.TraceValue = TraceValue = {}));
    exports.TraceValues = TraceValue;
    (function(Trace2) {
      function fromString(value) {
        if (!Is.string(value)) {
          return Trace2.Off;
        }
        value = value.toLowerCase();
        switch (value) {
          case "off":
            return Trace2.Off;
          case "messages":
            return Trace2.Messages;
          case "compact":
            return Trace2.Compact;
          case "verbose":
            return Trace2.Verbose;
          default:
            return Trace2.Off;
        }
      }
      Trace2.fromString = fromString;
      function toString(value) {
        switch (value) {
          case Trace2.Off:
            return "off";
          case Trace2.Messages:
            return "messages";
          case Trace2.Compact:
            return "compact";
          case Trace2.Verbose:
            return "verbose";
          default:
            return "off";
        }
      }
      Trace2.toString = toString;
    })(Trace || (exports.Trace = Trace = {}));
    var TraceFormat;
    (function(TraceFormat2) {
      TraceFormat2["Text"] = "text";
      TraceFormat2["JSON"] = "json";
    })(TraceFormat || (exports.TraceFormat = TraceFormat = {}));
    (function(TraceFormat2) {
      function fromString(value) {
        if (!Is.string(value)) {
          return TraceFormat2.Text;
        }
        value = value.toLowerCase();
        if (value === "json") {
          return TraceFormat2.JSON;
        } else {
          return TraceFormat2.Text;
        }
      }
      TraceFormat2.fromString = fromString;
    })(TraceFormat || (exports.TraceFormat = TraceFormat = {}));
    var SetTraceNotification;
    (function(SetTraceNotification2) {
      SetTraceNotification2.type = new messages_1.NotificationType("$/setTrace");
    })(SetTraceNotification || (exports.SetTraceNotification = SetTraceNotification = {}));
    var LogTraceNotification;
    (function(LogTraceNotification2) {
      LogTraceNotification2.type = new messages_1.NotificationType("$/logTrace");
    })(LogTraceNotification || (exports.LogTraceNotification = LogTraceNotification = {}));
    var ConnectionErrors;
    (function(ConnectionErrors2) {
      ConnectionErrors2[ConnectionErrors2["Closed"] = 1] = "Closed";
      ConnectionErrors2[ConnectionErrors2["Disposed"] = 2] = "Disposed";
      ConnectionErrors2[ConnectionErrors2["AlreadyListening"] = 3] = "AlreadyListening";
    })(ConnectionErrors || (exports.ConnectionErrors = ConnectionErrors = {}));
    var ConnectionError = class _ConnectionError extends Error {
      code;
      constructor(code, message) {
        super(message);
        this.code = code;
        Object.setPrototypeOf(this, _ConnectionError.prototype);
      }
    };
    exports.ConnectionError = ConnectionError;
    var ConnectionStrategy;
    (function(ConnectionStrategy2) {
      function is(value) {
        const candidate = value;
        return candidate && Is.func(candidate.cancelUndispatched);
      }
      ConnectionStrategy2.is = is;
    })(ConnectionStrategy || (exports.ConnectionStrategy = ConnectionStrategy = {}));
    var IdCancellationReceiverStrategy;
    (function(IdCancellationReceiverStrategy2) {
      function is(value) {
        const candidate = value;
        return candidate && (candidate.kind === void 0 || candidate.kind === "id") && Is.func(candidate.createCancellationTokenSource) && (candidate.dispose === void 0 || Is.func(candidate.dispose));
      }
      IdCancellationReceiverStrategy2.is = is;
    })(IdCancellationReceiverStrategy || (exports.IdCancellationReceiverStrategy = IdCancellationReceiverStrategy = {}));
    var RequestCancellationReceiverStrategy;
    (function(RequestCancellationReceiverStrategy2) {
      function is(value) {
        const candidate = value;
        return candidate && candidate.kind === "request" && Is.func(candidate.createCancellationTokenSource) && (candidate.dispose === void 0 || Is.func(candidate.dispose));
      }
      RequestCancellationReceiverStrategy2.is = is;
    })(RequestCancellationReceiverStrategy || (exports.RequestCancellationReceiverStrategy = RequestCancellationReceiverStrategy = {}));
    var CancellationReceiverStrategy;
    (function(CancellationReceiverStrategy2) {
      CancellationReceiverStrategy2.Message = Object.freeze({
        createCancellationTokenSource(_) {
          return new cancellation_1.CancellationTokenSource();
        }
      });
      function is(value) {
        return IdCancellationReceiverStrategy.is(value) || RequestCancellationReceiverStrategy.is(value);
      }
      CancellationReceiverStrategy2.is = is;
    })(CancellationReceiverStrategy || (exports.CancellationReceiverStrategy = CancellationReceiverStrategy = {}));
    var CancellationSenderStrategy;
    (function(CancellationSenderStrategy2) {
      CancellationSenderStrategy2.Message = Object.freeze({
        sendCancellation(conn, id) {
          return conn.sendNotification(CancelNotification.type, { id });
        },
        cleanup(_) {
        }
      });
      function is(value) {
        const candidate = value;
        return candidate && Is.func(candidate.sendCancellation) && Is.func(candidate.cleanup);
      }
      CancellationSenderStrategy2.is = is;
    })(CancellationSenderStrategy || (exports.CancellationSenderStrategy = CancellationSenderStrategy = {}));
    var CancellationStrategy;
    (function(CancellationStrategy2) {
      CancellationStrategy2.Message = Object.freeze({
        receiver: CancellationReceiverStrategy.Message,
        sender: CancellationSenderStrategy.Message
      });
      function is(value) {
        const candidate = value;
        return candidate && CancellationReceiverStrategy.is(candidate.receiver) && CancellationSenderStrategy.is(candidate.sender);
      }
      CancellationStrategy2.is = is;
    })(CancellationStrategy || (exports.CancellationStrategy = CancellationStrategy = {}));
    var MessageStrategy;
    (function(MessageStrategy2) {
      function is(value) {
        const candidate = value;
        return candidate && Is.func(candidate.handleMessage);
      }
      MessageStrategy2.is = is;
    })(MessageStrategy || (exports.MessageStrategy = MessageStrategy = {}));
    var ConnectionOptions;
    (function(ConnectionOptions2) {
      function is(value) {
        const candidate = value;
        return candidate && (CancellationStrategy.is(candidate.cancellationStrategy) || ConnectionStrategy.is(candidate.connectionStrategy) || MessageStrategy.is(candidate.messageStrategy) || Is.number(candidate.maxParallelism));
      }
      ConnectionOptions2.is = is;
    })(ConnectionOptions || (exports.ConnectionOptions = ConnectionOptions = {}));
    var ConnectionState;
    (function(ConnectionState2) {
      ConnectionState2[ConnectionState2["New"] = 1] = "New";
      ConnectionState2[ConnectionState2["Listening"] = 2] = "Listening";
      ConnectionState2[ConnectionState2["Closed"] = 3] = "Closed";
      ConnectionState2[ConnectionState2["Disposed"] = 4] = "Disposed";
    })(ConnectionState || (ConnectionState = {}));
    function createMessageConnection3(messageReader, messageWriter, _logger, options) {
      const logger = _logger !== void 0 ? _logger : exports.NullLogger;
      let sequenceNumber = 0;
      let notificationSequenceNumber = 0;
      let unknownResponseSequenceNumber = 0;
      const version = "2.0";
      const maxParallelism = options?.maxParallelism ?? -1;
      let inFlight = 0;
      let starRequestHandler = void 0;
      const requestHandlers = /* @__PURE__ */ new Map();
      let starNotificationHandler = void 0;
      const notificationHandlers = /* @__PURE__ */ new Map();
      const progressHandlers = /* @__PURE__ */ new Map();
      let timer;
      let messageQueue = new linkedMap_1.LinkedMap();
      let responsePromises = /* @__PURE__ */ new Map();
      let knownCanceledRequests = /* @__PURE__ */ new Set();
      let requestTokens = /* @__PURE__ */ new Map();
      let trace = Trace.Off;
      let traceFormat = TraceFormat.Text;
      let tracer;
      let state = ConnectionState.New;
      const errorEmitter = new events_1.Emitter();
      const closeEmitter = new events_1.Emitter();
      const unhandledNotificationEmitter = new events_1.Emitter();
      const unhandledProgressEmitter = new events_1.Emitter();
      const disposeEmitter = new events_1.Emitter();
      const cancellationStrategy = options && options.cancellationStrategy ? options.cancellationStrategy : CancellationStrategy.Message;
      function cancelUndispatched(_message) {
        return void 0;
      }
      function isListening() {
        return state === ConnectionState.Listening;
      }
      function isClosed() {
        return state === ConnectionState.Closed;
      }
      function isDisposed() {
        return state === ConnectionState.Disposed;
      }
      function closeHandler() {
        if (state === ConnectionState.New || state === ConnectionState.Listening) {
          state = ConnectionState.Closed;
          closeEmitter.fire(void 0);
        }
      }
      function readErrorHandler(error) {
        errorEmitter.fire([error, void 0, void 0]);
      }
      function writeErrorHandler(data) {
        errorEmitter.fire(data);
      }
      messageReader.onClose(closeHandler);
      messageReader.onError(readErrorHandler);
      messageWriter.onClose(closeHandler);
      messageWriter.onError(writeErrorHandler);
      function createRequestQueueKey(id) {
        if (id === null) {
          throw new Error(`Can't send requests with id null since the response can't be correlated.`);
        }
        return "req-" + id.toString();
      }
      function createResponseQueueKey(id) {
        if (id === null) {
          return "res-unknown-" + (++unknownResponseSequenceNumber).toString();
        } else {
          return "res-" + id.toString();
        }
      }
      function createNotificationQueueKey() {
        return "not-" + (++notificationSequenceNumber).toString();
      }
      function addMessageToQueue(queue, message) {
        if (messages_1.Message.isRequest(message)) {
          queue.set(createRequestQueueKey(message.id), message);
        } else if (messages_1.Message.isResponse(message)) {
          if (maxParallelism === -1) {
            queue.set(createResponseQueueKey(message.id), message);
          } else {
            handleResponse(message);
          }
        } else {
          queue.set(createNotificationQueueKey(), message);
        }
      }
      function triggerMessageQueue() {
        if (timer || messageQueue.size === 0) {
          return;
        }
        if (maxParallelism !== -1 && inFlight >= maxParallelism) {
          return;
        }
        timer = (0, ral_1.default)().timer.setImmediate(async () => {
          timer = void 0;
          if (messageQueue.size === 0) {
            return;
          }
          if (maxParallelism !== -1 && inFlight >= maxParallelism) {
            return;
          }
          const message = messageQueue.shift();
          let result;
          try {
            inFlight++;
            const messageStrategy = options?.messageStrategy;
            if (MessageStrategy.is(messageStrategy)) {
              result = messageStrategy.handleMessage(message, handleMessage);
            } else {
              result = handleMessage(message);
            }
          } catch (error) {
            logger.error(`Processing message queue failed: ${error.toString()}`);
          } finally {
            if (result instanceof Promise) {
              result.then(() => {
              }).catch((error) => {
                logger.error(`Processing message queue failed: ${error.toString()}`);
              }).finally(() => {
                inFlight--;
                triggerMessageQueue();
              });
            } else {
              inFlight--;
            }
            triggerMessageQueue();
          }
        });
      }
      async function handleMessage(message) {
        if (messages_1.Message.isRequest(message)) {
          return handleRequest(message);
        } else if (messages_1.Message.isNotification(message)) {
          return handleNotification(message);
        } else if (messages_1.Message.isResponse(message)) {
          return handleResponse(message);
        } else {
          return handleInvalidMessage(message);
        }
      }
      const callback = (message) => {
        try {
          if (messages_1.Message.isNotification(message) && message.method === CancelNotification.type.method) {
            const cancelId = message.params.id;
            const key = createRequestQueueKey(cancelId);
            const toCancel = messageQueue.get(key);
            if (messages_1.Message.isRequest(toCancel)) {
              const strategy = options?.connectionStrategy;
              const response = strategy && strategy.cancelUndispatched ? strategy.cancelUndispatched(toCancel, cancelUndispatched) : cancelUndispatched(toCancel);
              if (response && (response.error !== void 0 || response.result !== void 0)) {
                messageQueue.delete(key);
                requestTokens.delete(cancelId);
                response.id = toCancel.id;
                traceSendingResponse(response, message.method, Date.now());
                messageWriter.write(response).catch(() => logger.error(`Sending response for canceled message failed.`));
                return;
              }
            }
            const cancellationToken = requestTokens.get(cancelId);
            if (cancellationToken !== void 0) {
              cancellationToken.cancel();
              traceReceivedNotification(message);
              return;
            } else {
              knownCanceledRequests.add(cancelId);
            }
          }
          addMessageToQueue(messageQueue, message);
        } finally {
          triggerMessageQueue();
        }
      };
      async function handleRequest(requestMessage) {
        if (isDisposed()) {
          return Promise.resolve();
        }
        function reply(resultOrError, method, startTime2) {
          const message = {
            jsonrpc: version,
            id: requestMessage.id
          };
          if (resultOrError instanceof messages_1.ResponseError) {
            message.error = resultOrError.toJson();
          } else {
            message.result = resultOrError === void 0 ? null : resultOrError;
          }
          traceSendingResponse(message, method, startTime2);
          return messageWriter.write(message);
        }
        function replyError(error, method, startTime2) {
          const message = {
            jsonrpc: version,
            id: requestMessage.id,
            error: error.toJson()
          };
          traceSendingResponse(message, method, startTime2);
          return messageWriter.write(message);
        }
        traceReceivedRequest(requestMessage);
        const element = requestHandlers.get(requestMessage.method);
        let type;
        let requestHandler;
        if (element) {
          type = element.type;
          requestHandler = element.handler;
        }
        const startTime = Date.now();
        if (requestHandler || starRequestHandler) {
          const tokenKey = requestMessage.id ?? String(Date.now());
          const cancellationSource = IdCancellationReceiverStrategy.is(cancellationStrategy.receiver) ? cancellationStrategy.receiver.createCancellationTokenSource(tokenKey) : cancellationStrategy.receiver.createCancellationTokenSource(requestMessage);
          if (requestMessage.id !== null && knownCanceledRequests.has(requestMessage.id)) {
            cancellationSource.cancel();
          }
          if (requestMessage.id !== null) {
            requestTokens.set(tokenKey, cancellationSource);
          }
          try {
            let handlerResult;
            if (requestHandler) {
              if (requestMessage.params === void 0) {
                if (type !== void 0 && type.numberOfParams !== 0) {
                  return replyError(new messages_1.ResponseError(messages_1.ErrorCodes.InvalidParams, `Request ${requestMessage.method} defines ${type.numberOfParams} params but received none.`), requestMessage.method, startTime);
                }
                handlerResult = requestHandler(cancellationSource.token);
              } else if (Array.isArray(requestMessage.params)) {
                if (type !== void 0 && type.parameterStructures === messages_1.ParameterStructures.byName) {
                  return replyError(new messages_1.ResponseError(messages_1.ErrorCodes.InvalidParams, `Request ${requestMessage.method} defines parameters by name but received parameters by position`), requestMessage.method, startTime);
                }
                handlerResult = requestHandler(...requestMessage.params, cancellationSource.token);
              } else {
                if (type !== void 0 && type.parameterStructures === messages_1.ParameterStructures.byPosition) {
                  return replyError(new messages_1.ResponseError(messages_1.ErrorCodes.InvalidParams, `Request ${requestMessage.method} defines parameters by position but received parameters by name`), requestMessage.method, startTime);
                }
                handlerResult = requestHandler(requestMessage.params, cancellationSource.token);
              }
            } else if (starRequestHandler) {
              handlerResult = starRequestHandler(requestMessage.method, requestMessage.params, cancellationSource.token);
            }
            const resultOrError = await handlerResult;
            await reply(resultOrError, requestMessage.method, startTime);
          } catch (error) {
            if (error instanceof messages_1.ResponseError) {
              await reply(error, requestMessage.method, startTime);
            } else if (error && Is.string(error.message)) {
              await replyError(new messages_1.ResponseError(messages_1.ErrorCodes.InternalError, `Request ${requestMessage.method} failed with message: ${error.message}`), requestMessage.method, startTime);
            } else {
              await replyError(new messages_1.ResponseError(messages_1.ErrorCodes.InternalError, `Request ${requestMessage.method} failed unexpectedly without providing any details.`), requestMessage.method, startTime);
            }
          } finally {
            requestTokens.delete(tokenKey);
          }
        } else {
          await replyError(new messages_1.ResponseError(messages_1.ErrorCodes.MethodNotFound, `Unhandled method ${requestMessage.method}`), requestMessage.method, startTime);
        }
      }
      function handleResponse(responseMessage) {
        if (isDisposed()) {
          return;
        }
        if (responseMessage.id === null) {
          if (responseMessage.error) {
            logger.error(`Received response message without id: Error is: 
${JSON.stringify(responseMessage.error, void 0, 4)}`);
          } else {
            logger.error(`Received response message without id. No further error information provided.`);
          }
        } else {
          const key = responseMessage.id;
          const responsePromise = responsePromises.get(key);
          traceReceivedResponse(responseMessage, responsePromise);
          if (responsePromise !== void 0) {
            responsePromises.delete(key);
            try {
              if (responseMessage.error) {
                const error = responseMessage.error;
                responsePromise.reject(new messages_1.ResponseError(error.code, error.message, error.data));
              } else if (responseMessage.result !== void 0) {
                responsePromise.resolve(responseMessage.result);
              } else {
                throw new Error("Should never happen.");
              }
            } catch (error) {
              if (error.message) {
                logger.error(`Response handler '${responsePromise.method}' failed with message: ${error.message}`);
              } else {
                logger.error(`Response handler '${responsePromise.method}' failed unexpectedly.`);
              }
            }
          }
        }
      }
      async function handleNotification(message) {
        if (isDisposed()) {
          return;
        }
        let type = void 0;
        let notificationHandler;
        if (message.method === CancelNotification.type.method) {
          const cancelId = message.params.id;
          knownCanceledRequests.delete(cancelId);
          traceReceivedNotification(message);
          return;
        } else {
          const element = notificationHandlers.get(message.method);
          if (element) {
            notificationHandler = element.handler;
            type = element.type;
          }
        }
        if (notificationHandler || starNotificationHandler) {
          try {
            traceReceivedNotification(message);
            if (notificationHandler) {
              if (message.params === void 0) {
                if (type !== void 0) {
                  if (type.numberOfParams !== 0 && type.parameterStructures !== messages_1.ParameterStructures.byName) {
                    logger.error(`Notification ${message.method} defines ${type.numberOfParams} params but received none.`);
                  }
                }
                await notificationHandler();
              } else if (Array.isArray(message.params)) {
                const params = message.params;
                if (message.method === ProgressNotification.type.method && params.length === 2 && ProgressToken.is(params[0])) {
                  await notificationHandler({ token: params[0], value: params[1] });
                } else {
                  if (type !== void 0) {
                    if (type.parameterStructures === messages_1.ParameterStructures.byName) {
                      logger.error(`Notification ${message.method} defines parameters by name but received parameters by position`);
                    }
                    if (type.numberOfParams !== message.params.length) {
                      logger.error(`Notification ${message.method} defines ${type.numberOfParams} params but received ${params.length} arguments`);
                    }
                  }
                  await notificationHandler(...params);
                }
              } else {
                if (type !== void 0 && type.parameterStructures === messages_1.ParameterStructures.byPosition) {
                  logger.error(`Notification ${message.method} defines parameters by position but received parameters by name`);
                }
                await notificationHandler(message.params);
              }
            } else if (starNotificationHandler) {
              await starNotificationHandler(message.method, message.params);
            }
          } catch (error) {
            if (error.message) {
              logger.error(`Notification handler '${message.method}' failed with message: ${error.message}`);
            } else {
              logger.error(`Notification handler '${message.method}' failed unexpectedly.`);
            }
          }
        } else {
          unhandledNotificationEmitter.fire(message);
        }
      }
      function handleInvalidMessage(message) {
        if (!message) {
          logger.error("Received empty message.");
          return;
        }
        logger.error(`Received message which is neither a response nor a notification message:
${JSON.stringify(message, null, 4)}`);
        const responseMessage = message;
        if (Is.string(responseMessage.id) || Is.number(responseMessage.id)) {
          const key = responseMessage.id;
          const responseHandler = responsePromises.get(key);
          if (responseHandler) {
            responseHandler.reject(new Error("The received response has neither a result nor an error property."));
          }
        }
      }
      function stringifyTrace(params) {
        if (params === void 0 || params === null) {
          return void 0;
        }
        switch (trace) {
          case Trace.Verbose:
            return JSON.stringify(params, null, 4);
          case Trace.Compact:
            return JSON.stringify(params);
          default:
            return void 0;
        }
      }
      function traceSendingRequest(message) {
        if (trace === Trace.Off || !tracer) {
          return;
        }
        if (traceFormat === TraceFormat.Text) {
          let data = void 0;
          if ((trace === Trace.Verbose || trace === Trace.Compact) && message.params) {
            data = `Params: ${stringifyTrace(message.params)}`;
          }
          tracer.log(`Sending request '${message.method} - (${message.id})'.`, data);
        } else {
          logLSPMessage("send-request", message);
        }
      }
      function traceSendingNotification(message) {
        if (trace === Trace.Off || !tracer) {
          return;
        }
        if (traceFormat === TraceFormat.Text) {
          let data = void 0;
          if (trace === Trace.Verbose || trace === Trace.Compact) {
            if (message.params) {
              data = `Params: ${stringifyTrace(message.params)}`;
            } else {
              data = "No parameters provided.";
            }
          }
          tracer.log(`Sending notification '${message.method}'.`, data);
        } else {
          logLSPMessage("send-notification", message);
        }
      }
      function traceSendingResponse(message, method, startTime) {
        if (trace === Trace.Off || !tracer) {
          return;
        }
        if (traceFormat === TraceFormat.Text) {
          let data = void 0;
          if (trace === Trace.Verbose || trace === Trace.Compact) {
            if (message.error && message.error.data) {
              data = `Error data: ${stringifyTrace(message.error.data)}`;
            } else {
              if (message.result) {
                data = `Result: ${stringifyTrace(message.result)}`;
              } else if (message.error === void 0) {
                data = "No result returned.";
              }
            }
          }
          const error = message.error ? ` Request failed: ${message.error.message} (${message.error.code}).` : "";
          tracer.log(`Sending response '${method} - (${message.id})'. Processing request took ${Date.now() - startTime}ms.${error}`, data);
        } else {
          logLSPMessage("send-response", message);
        }
      }
      function traceReceivedRequest(message) {
        if (trace === Trace.Off || !tracer) {
          return;
        }
        if (traceFormat === TraceFormat.Text) {
          let data = void 0;
          if ((trace === Trace.Verbose || trace === Trace.Compact) && message.params) {
            data = `Params: ${stringifyTrace(message.params)}`;
          }
          tracer.log(`Received request '${message.method} - (${message.id})'.`, data);
        } else {
          logLSPMessage("receive-request", message);
        }
      }
      function traceReceivedNotification(message) {
        if (trace === Trace.Off || !tracer || message.method === LogTraceNotification.type.method) {
          return;
        }
        if (traceFormat === TraceFormat.Text) {
          let data = void 0;
          if (trace === Trace.Verbose || trace === Trace.Compact) {
            if (message.params) {
              data = `Params: ${stringifyTrace(message.params)}`;
            } else {
              data = "No parameters provided.";
            }
          }
          tracer.log(`Received notification '${message.method}'.`, data);
        } else {
          logLSPMessage("receive-notification", message);
        }
      }
      function traceReceivedResponse(message, responsePromise) {
        if (trace === Trace.Off || !tracer) {
          return;
        }
        if (traceFormat === TraceFormat.Text) {
          let data = void 0;
          if (trace === Trace.Verbose || trace === Trace.Compact) {
            if (message.error && message.error.data) {
              data = `Error data: ${stringifyTrace(message.error.data)}`;
            } else {
              if (message.result) {
                data = `Result: ${stringifyTrace(message.result)}`;
              } else if (message.error === void 0) {
                data = "No result returned.";
              }
            }
          }
          if (responsePromise) {
            const error = message.error ? ` Request failed: ${message.error.message} (${message.error.code}).` : "";
            tracer.log(`Received response '${responsePromise.method} - (${message.id})' in ${Date.now() - responsePromise.timerStart}ms.${error}`, data);
          } else {
            tracer.log(`Received response ${message.id} without active response promise.`, data);
          }
        } else {
          logLSPMessage("receive-response", message);
        }
      }
      function logLSPMessage(type, message) {
        if (!tracer || trace === Trace.Off) {
          return;
        }
        const lspMessage = {
          isLSPMessage: true,
          type,
          message,
          timestamp: Date.now()
        };
        tracer.log(lspMessage);
      }
      function throwIfClosedOrDisposed() {
        if (isClosed()) {
          throw new ConnectionError(ConnectionErrors.Closed, "Connection is closed.");
        }
        if (isDisposed()) {
          throw new ConnectionError(ConnectionErrors.Disposed, "Connection is disposed.");
        }
      }
      function throwIfListening() {
        if (isListening()) {
          throw new ConnectionError(ConnectionErrors.AlreadyListening, "Connection is already listening");
        }
      }
      function throwIfNotListening() {
        if (!isListening()) {
          throw new Error("Call listen() first.");
        }
      }
      function undefinedToNull(param) {
        if (param === void 0) {
          return null;
        } else {
          return param;
        }
      }
      function nullToUndefined(param) {
        if (param === null) {
          return void 0;
        } else {
          return param;
        }
      }
      function isNamedParam(param) {
        return param !== void 0 && param !== null && !Array.isArray(param) && typeof param === "object";
      }
      function computeSingleParam(parameterStructures, param) {
        switch (parameterStructures) {
          case messages_1.ParameterStructures.auto:
            if (isNamedParam(param)) {
              return nullToUndefined(param);
            } else {
              return [undefinedToNull(param)];
            }
          case messages_1.ParameterStructures.byName:
            if (!isNamedParam(param)) {
              throw new Error(`Received parameters by name but param is not an object literal.`);
            }
            return nullToUndefined(param);
          case messages_1.ParameterStructures.byPosition:
            return [undefinedToNull(param)];
          default:
            throw new Error(`Unknown parameter structure ${parameterStructures.toString()}`);
        }
      }
      function computeMessageParams(type, params) {
        let result;
        const numberOfParams = type.numberOfParams;
        switch (numberOfParams) {
          case 0:
            result = void 0;
            break;
          case 1:
            result = computeSingleParam(type.parameterStructures, params[0]);
            break;
          default:
            result = [];
            for (let i = 0; i < params.length && i < numberOfParams; i++) {
              result.push(undefinedToNull(params[i]));
            }
            if (params.length < numberOfParams) {
              for (let i = params.length; i < numberOfParams; i++) {
                result.push(null);
              }
            }
            break;
        }
        return result;
      }
      const connection = {
        sendNotification: (type, ...args) => {
          throwIfClosedOrDisposed();
          let method;
          let messageParams;
          if (Is.string(type)) {
            method = type;
            const first = args[0];
            let paramStart = 0;
            let parameterStructures = messages_1.ParameterStructures.auto;
            if (messages_1.ParameterStructures.is(first)) {
              paramStart = 1;
              parameterStructures = first;
            }
            const paramEnd = args.length;
            const numberOfParams = paramEnd - paramStart;
            switch (numberOfParams) {
              case 0:
                messageParams = void 0;
                break;
              case 1:
                messageParams = computeSingleParam(parameterStructures, args[paramStart]);
                break;
              default:
                if (parameterStructures === messages_1.ParameterStructures.byName) {
                  throw new Error(`Received ${numberOfParams} parameters for 'by Name' notification parameter structure.`);
                }
                messageParams = args.slice(paramStart, paramEnd).map((value) => undefinedToNull(value));
                break;
            }
          } else {
            const params = args;
            method = type.method;
            messageParams = computeMessageParams(type, params);
          }
          const notificationMessage = {
            jsonrpc: version,
            method,
            params: messageParams
          };
          traceSendingNotification(notificationMessage);
          return messageWriter.write(notificationMessage).catch((error) => {
            logger.error(`Sending notification failed.`);
            throw error;
          });
        },
        onNotification: (type, handler) => {
          throwIfClosedOrDisposed();
          let method;
          if (Is.func(type)) {
            starNotificationHandler = type;
          } else if (handler) {
            if (Is.string(type)) {
              method = type;
              notificationHandlers.set(type, { type: void 0, handler });
            } else {
              method = type.method;
              notificationHandlers.set(type.method, { type, handler });
            }
          }
          return {
            dispose: () => {
              if (method !== void 0) {
                if (notificationHandlers.get(method)?.handler === handler) {
                  notificationHandlers.delete(method);
                }
              } else if (starNotificationHandler === type) {
                starNotificationHandler = void 0;
              }
            }
          };
        },
        onProgress: (_type, token, handler) => {
          if (progressHandlers.has(token)) {
            throw new Error(`Progress handler for token ${token} already registered`);
          }
          progressHandlers.set(token, handler);
          return {
            dispose: () => {
              if (progressHandlers.get(token) === handler) {
                progressHandlers.delete(token);
              }
            }
          };
        },
        sendProgress: (_type, token, value) => {
          return connection.sendNotification(ProgressNotification.type, { token, value });
        },
        onUnhandledProgress: unhandledProgressEmitter.event,
        sendRequest: (type, ...args) => {
          throwIfClosedOrDisposed();
          throwIfNotListening();
          function sendCancellation(connection2, id2) {
            const p = cancellationStrategy.sender.sendCancellation(connection2, id2);
            if (p === void 0) {
              logger.log(`Received no promise from cancellation strategy when cancelling id ${id2}`);
            } else {
              p.catch(() => {
                logger.log(`Sending cancellation messages for id ${id2} failed.`);
              });
            }
          }
          let method;
          let messageParams;
          let token = void 0;
          if (Is.string(type)) {
            method = type;
            const first = args[0];
            const last = args[args.length - 1];
            let paramStart = 0;
            let parameterStructures = messages_1.ParameterStructures.auto;
            if (messages_1.ParameterStructures.is(first)) {
              paramStart = 1;
              parameterStructures = first;
            }
            let paramEnd = args.length;
            if (cancellation_1.CancellationToken.is(last)) {
              paramEnd = paramEnd - 1;
              token = last;
            }
            const numberOfParams = paramEnd - paramStart;
            switch (numberOfParams) {
              case 0:
                messageParams = void 0;
                break;
              case 1:
                messageParams = computeSingleParam(parameterStructures, args[paramStart]);
                break;
              default:
                if (parameterStructures === messages_1.ParameterStructures.byName) {
                  throw new Error(`Received ${numberOfParams} parameters for 'by Name' request parameter structure.`);
                }
                messageParams = args.slice(paramStart, paramEnd).map((value) => undefinedToNull(value));
                break;
            }
          } else {
            const params = args;
            method = type.method;
            messageParams = computeMessageParams(type, params);
            const numberOfParams = type.numberOfParams;
            token = cancellation_1.CancellationToken.is(params[numberOfParams]) ? params[numberOfParams] : void 0;
          }
          const id = sequenceNumber++;
          let disposable;
          let tokenWasCancelled = false;
          if (token !== void 0) {
            if (token.isCancellationRequested) {
              tokenWasCancelled = true;
            } else {
              disposable = token.onCancellationRequested(() => {
                sendCancellation(connection, id);
              });
            }
          }
          const requestMessage = {
            jsonrpc: version,
            id,
            method,
            params: messageParams
          };
          traceSendingRequest(requestMessage);
          if (typeof cancellationStrategy.sender.enableCancellation === "function") {
            cancellationStrategy.sender.enableCancellation(requestMessage);
          }
          return new Promise(async (resolve, reject) => {
            const resolveWithCleanup = (r) => {
              resolve(r);
              cancellationStrategy.sender.cleanup(id);
              disposable?.dispose();
            };
            const rejectWithCleanup = (r) => {
              reject(r);
              cancellationStrategy.sender.cleanup(id);
              disposable?.dispose();
            };
            const responsePromise = { method, timerStart: Date.now(), resolve: resolveWithCleanup, reject: rejectWithCleanup };
            try {
              responsePromises.set(id, responsePromise);
              await messageWriter.write(requestMessage);
              if (tokenWasCancelled) {
                sendCancellation(connection, id);
              }
            } catch (error) {
              responsePromises.delete(id);
              responsePromise.reject(new messages_1.ResponseError(messages_1.ErrorCodes.MessageWriteError, error.message ? error.message : "Unknown reason"));
              logger.error(`Sending request failed.`);
            }
          });
        },
        onRequest: (type, handler) => {
          throwIfClosedOrDisposed();
          let method = null;
          if (StarRequestHandler.is(type)) {
            method = void 0;
            starRequestHandler = type;
          } else if (Is.string(type)) {
            method = null;
            if (handler !== void 0) {
              method = type;
              requestHandlers.set(type, { handler, type: void 0 });
            }
          } else {
            if (handler !== void 0) {
              method = type.method;
              requestHandlers.set(type.method, { type, handler });
            }
          }
          return {
            dispose: () => {
              if (method === null) {
                return;
              }
              if (method !== void 0) {
                if (requestHandlers.get(method)?.handler === handler) {
                  requestHandlers.delete(method);
                }
              } else if (starRequestHandler === type) {
                starRequestHandler = void 0;
              }
            }
          };
        },
        hasPendingResponse: () => {
          return responsePromises.size > 0;
        },
        trace: async (_value, _tracer, sendNotificationOrTraceOptions) => {
          let _sendNotification = false;
          let _traceFormat = TraceFormat.Text;
          if (sendNotificationOrTraceOptions !== void 0) {
            if (Is.boolean(sendNotificationOrTraceOptions)) {
              _sendNotification = sendNotificationOrTraceOptions;
            } else {
              _sendNotification = sendNotificationOrTraceOptions.sendNotification || false;
              _traceFormat = sendNotificationOrTraceOptions.traceFormat || TraceFormat.Text;
            }
          }
          trace = _value;
          traceFormat = _traceFormat;
          if (trace === Trace.Off) {
            tracer = void 0;
          } else {
            tracer = _tracer;
          }
          if (_sendNotification && !isClosed() && !isDisposed()) {
            await connection.sendNotification(SetTraceNotification.type, { value: Trace.toString(_value) });
          }
        },
        onError: errorEmitter.event,
        onClose: closeEmitter.event,
        onUnhandledNotification: unhandledNotificationEmitter.event,
        onDispose: disposeEmitter.event,
        end: () => {
          messageWriter.end();
        },
        dispose: () => {
          if (isDisposed()) {
            return;
          }
          state = ConnectionState.Disposed;
          disposeEmitter.fire(void 0);
          const error = new messages_1.ResponseError(messages_1.ErrorCodes.PendingResponseRejected, "Pending response rejected since connection got disposed");
          for (const promise of responsePromises.values()) {
            promise.reject(error);
          }
          responsePromises = /* @__PURE__ */ new Map();
          requestTokens = /* @__PURE__ */ new Map();
          knownCanceledRequests = /* @__PURE__ */ new Set();
          messageQueue = new linkedMap_1.LinkedMap();
          if (Is.func(messageWriter.dispose)) {
            messageWriter.dispose();
          }
          if (Is.func(messageReader.dispose)) {
            messageReader.dispose();
          }
        },
        listen: () => {
          throwIfClosedOrDisposed();
          throwIfListening();
          state = ConnectionState.Listening;
          messageReader.listen(callback);
        },
        inspect: () => {
          (0, ral_1.default)().console.log("inspect");
        }
      };
      connection.onNotification(LogTraceNotification.type, (params) => {
        if (trace === Trace.Off || !tracer) {
          return;
        }
        const verbose = trace === Trace.Verbose || trace === Trace.Compact;
        tracer.log(params.message, verbose ? params.verbose : void 0);
      });
      connection.onNotification(ProgressNotification.type, async (params) => {
        const handler = progressHandlers.get(params.token);
        if (handler) {
          await handler(params.value);
        } else {
          unhandledProgressEmitter.fire(params);
        }
      });
      return connection;
    }
  }
});

// node_modules/vscode-jsonrpc/lib/common/api.js
var require_api = __commonJS({
  "node_modules/vscode-jsonrpc/lib/common/api.js"(exports) {
    "use strict";
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ProgressType = exports.ProgressToken = exports.createMessageConnection = exports.NullLogger = exports.ConnectionOptions = exports.ConnectionStrategy = exports.AbstractMessageBuffer = exports.WriteableStreamMessageWriter = exports.AbstractMessageWriter = exports.MessageWriter = exports.ReadableStreamMessageReader = exports.AbstractMessageReader = exports.MessageReader = exports.SharedArrayReceiverStrategy = exports.SharedArraySenderStrategy = exports.CancellationToken = exports.CancellationTokenSource = exports.Emitter = exports.Event = exports.Disposable = exports.LRUCache = exports.Touch = exports.LinkedMap = exports.ParameterStructures = exports.NotificationType9 = exports.NotificationType8 = exports.NotificationType7 = exports.NotificationType6 = exports.NotificationType5 = exports.NotificationType4 = exports.NotificationType3 = exports.NotificationType2 = exports.NotificationType1 = exports.NotificationType0 = exports.NotificationType = exports.ErrorCodes = exports.ResponseError = exports.RequestType9 = exports.RequestType8 = exports.RequestType7 = exports.RequestType6 = exports.RequestType5 = exports.RequestType4 = exports.RequestType3 = exports.RequestType2 = exports.RequestType1 = exports.RequestType0 = exports.RequestType = exports.Message = exports.RAL = void 0;
    exports.MessageStrategy = exports.CancellationStrategy = exports.CancellationSenderStrategy = exports.RequestCancellationReceiverStrategy = exports.IdCancellationReceiverStrategy = exports.CancellationReceiverStrategy = exports.ConnectionError = exports.ConnectionErrors = exports.LogTraceNotification = exports.SetTraceNotification = exports.TraceFormat = exports.TraceValues = exports.TraceValue = exports.Trace = void 0;
    var messages_1 = require_messages();
    Object.defineProperty(exports, "Message", { enumerable: true, get: function() {
      return messages_1.Message;
    } });
    Object.defineProperty(exports, "RequestType", { enumerable: true, get: function() {
      return messages_1.RequestType;
    } });
    Object.defineProperty(exports, "RequestType0", { enumerable: true, get: function() {
      return messages_1.RequestType0;
    } });
    Object.defineProperty(exports, "RequestType1", { enumerable: true, get: function() {
      return messages_1.RequestType1;
    } });
    Object.defineProperty(exports, "RequestType2", { enumerable: true, get: function() {
      return messages_1.RequestType2;
    } });
    Object.defineProperty(exports, "RequestType3", { enumerable: true, get: function() {
      return messages_1.RequestType3;
    } });
    Object.defineProperty(exports, "RequestType4", { enumerable: true, get: function() {
      return messages_1.RequestType4;
    } });
    Object.defineProperty(exports, "RequestType5", { enumerable: true, get: function() {
      return messages_1.RequestType5;
    } });
    Object.defineProperty(exports, "RequestType6", { enumerable: true, get: function() {
      return messages_1.RequestType6;
    } });
    Object.defineProperty(exports, "RequestType7", { enumerable: true, get: function() {
      return messages_1.RequestType7;
    } });
    Object.defineProperty(exports, "RequestType8", { enumerable: true, get: function() {
      return messages_1.RequestType8;
    } });
    Object.defineProperty(exports, "RequestType9", { enumerable: true, get: function() {
      return messages_1.RequestType9;
    } });
    Object.defineProperty(exports, "ResponseError", { enumerable: true, get: function() {
      return messages_1.ResponseError;
    } });
    Object.defineProperty(exports, "ErrorCodes", { enumerable: true, get: function() {
      return messages_1.ErrorCodes;
    } });
    Object.defineProperty(exports, "NotificationType", { enumerable: true, get: function() {
      return messages_1.NotificationType;
    } });
    Object.defineProperty(exports, "NotificationType0", { enumerable: true, get: function() {
      return messages_1.NotificationType0;
    } });
    Object.defineProperty(exports, "NotificationType1", { enumerable: true, get: function() {
      return messages_1.NotificationType1;
    } });
    Object.defineProperty(exports, "NotificationType2", { enumerable: true, get: function() {
      return messages_1.NotificationType2;
    } });
    Object.defineProperty(exports, "NotificationType3", { enumerable: true, get: function() {
      return messages_1.NotificationType3;
    } });
    Object.defineProperty(exports, "NotificationType4", { enumerable: true, get: function() {
      return messages_1.NotificationType4;
    } });
    Object.defineProperty(exports, "NotificationType5", { enumerable: true, get: function() {
      return messages_1.NotificationType5;
    } });
    Object.defineProperty(exports, "NotificationType6", { enumerable: true, get: function() {
      return messages_1.NotificationType6;
    } });
    Object.defineProperty(exports, "NotificationType7", { enumerable: true, get: function() {
      return messages_1.NotificationType7;
    } });
    Object.defineProperty(exports, "NotificationType8", { enumerable: true, get: function() {
      return messages_1.NotificationType8;
    } });
    Object.defineProperty(exports, "NotificationType9", { enumerable: true, get: function() {
      return messages_1.NotificationType9;
    } });
    Object.defineProperty(exports, "ParameterStructures", { enumerable: true, get: function() {
      return messages_1.ParameterStructures;
    } });
    var linkedMap_1 = require_linkedMap();
    Object.defineProperty(exports, "LinkedMap", { enumerable: true, get: function() {
      return linkedMap_1.LinkedMap;
    } });
    Object.defineProperty(exports, "LRUCache", { enumerable: true, get: function() {
      return linkedMap_1.LRUCache;
    } });
    Object.defineProperty(exports, "Touch", { enumerable: true, get: function() {
      return linkedMap_1.Touch;
    } });
    var disposable_1 = require_disposable();
    Object.defineProperty(exports, "Disposable", { enumerable: true, get: function() {
      return disposable_1.Disposable;
    } });
    var events_1 = require_events();
    Object.defineProperty(exports, "Event", { enumerable: true, get: function() {
      return events_1.Event;
    } });
    Object.defineProperty(exports, "Emitter", { enumerable: true, get: function() {
      return events_1.Emitter;
    } });
    var cancellation_1 = require_cancellation();
    Object.defineProperty(exports, "CancellationTokenSource", { enumerable: true, get: function() {
      return cancellation_1.CancellationTokenSource;
    } });
    Object.defineProperty(exports, "CancellationToken", { enumerable: true, get: function() {
      return cancellation_1.CancellationToken;
    } });
    var sharedArrayCancellation_1 = require_sharedArrayCancellation();
    Object.defineProperty(exports, "SharedArraySenderStrategy", { enumerable: true, get: function() {
      return sharedArrayCancellation_1.SharedArraySenderStrategy;
    } });
    Object.defineProperty(exports, "SharedArrayReceiverStrategy", { enumerable: true, get: function() {
      return sharedArrayCancellation_1.SharedArrayReceiverStrategy;
    } });
    var messageReader_1 = require_messageReader();
    Object.defineProperty(exports, "MessageReader", { enumerable: true, get: function() {
      return messageReader_1.MessageReader;
    } });
    Object.defineProperty(exports, "AbstractMessageReader", { enumerable: true, get: function() {
      return messageReader_1.AbstractMessageReader;
    } });
    Object.defineProperty(exports, "ReadableStreamMessageReader", { enumerable: true, get: function() {
      return messageReader_1.ReadableStreamMessageReader;
    } });
    var messageWriter_1 = require_messageWriter();
    Object.defineProperty(exports, "MessageWriter", { enumerable: true, get: function() {
      return messageWriter_1.MessageWriter;
    } });
    Object.defineProperty(exports, "AbstractMessageWriter", { enumerable: true, get: function() {
      return messageWriter_1.AbstractMessageWriter;
    } });
    Object.defineProperty(exports, "WriteableStreamMessageWriter", { enumerable: true, get: function() {
      return messageWriter_1.WriteableStreamMessageWriter;
    } });
    var messageBuffer_1 = require_messageBuffer();
    Object.defineProperty(exports, "AbstractMessageBuffer", { enumerable: true, get: function() {
      return messageBuffer_1.AbstractMessageBuffer;
    } });
    var connection_1 = require_connection();
    Object.defineProperty(exports, "ConnectionStrategy", { enumerable: true, get: function() {
      return connection_1.ConnectionStrategy;
    } });
    Object.defineProperty(exports, "ConnectionOptions", { enumerable: true, get: function() {
      return connection_1.ConnectionOptions;
    } });
    Object.defineProperty(exports, "NullLogger", { enumerable: true, get: function() {
      return connection_1.NullLogger;
    } });
    Object.defineProperty(exports, "createMessageConnection", { enumerable: true, get: function() {
      return connection_1.createMessageConnection;
    } });
    Object.defineProperty(exports, "ProgressToken", { enumerable: true, get: function() {
      return connection_1.ProgressToken;
    } });
    Object.defineProperty(exports, "ProgressType", { enumerable: true, get: function() {
      return connection_1.ProgressType;
    } });
    Object.defineProperty(exports, "Trace", { enumerable: true, get: function() {
      return connection_1.Trace;
    } });
    Object.defineProperty(exports, "TraceValue", { enumerable: true, get: function() {
      return connection_1.TraceValue;
    } });
    Object.defineProperty(exports, "TraceFormat", { enumerable: true, get: function() {
      return connection_1.TraceFormat;
    } });
    Object.defineProperty(exports, "SetTraceNotification", { enumerable: true, get: function() {
      return connection_1.SetTraceNotification;
    } });
    Object.defineProperty(exports, "LogTraceNotification", { enumerable: true, get: function() {
      return connection_1.LogTraceNotification;
    } });
    Object.defineProperty(exports, "ConnectionErrors", { enumerable: true, get: function() {
      return connection_1.ConnectionErrors;
    } });
    Object.defineProperty(exports, "ConnectionError", { enumerable: true, get: function() {
      return connection_1.ConnectionError;
    } });
    Object.defineProperty(exports, "CancellationReceiverStrategy", { enumerable: true, get: function() {
      return connection_1.CancellationReceiverStrategy;
    } });
    Object.defineProperty(exports, "IdCancellationReceiverStrategy", { enumerable: true, get: function() {
      return connection_1.IdCancellationReceiverStrategy;
    } });
    Object.defineProperty(exports, "RequestCancellationReceiverStrategy", { enumerable: true, get: function() {
      return connection_1.RequestCancellationReceiverStrategy;
    } });
    Object.defineProperty(exports, "CancellationSenderStrategy", { enumerable: true, get: function() {
      return connection_1.CancellationSenderStrategy;
    } });
    Object.defineProperty(exports, "CancellationStrategy", { enumerable: true, get: function() {
      return connection_1.CancellationStrategy;
    } });
    Object.defineProperty(exports, "MessageStrategy", { enumerable: true, get: function() {
      return connection_1.MessageStrategy;
    } });
    Object.defineProperty(exports, "TraceValues", { enumerable: true, get: function() {
      return connection_1.TraceValues;
    } });
    var ral_1 = __importDefault(require_ral());
    exports.RAL = ral_1.default;
  }
});

// node_modules/vscode-jsonrpc/lib/node/ril.js
var require_ril = __commonJS({
  "node_modules/vscode-jsonrpc/lib/node/ril.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = __require("util");
    var crypto_1 = __require("crypto");
    var api_1 = require_api();
    var MessageBuffer = class _MessageBuffer extends api_1.AbstractMessageBuffer {
      static emptyBuffer = Buffer.allocUnsafe(0);
      constructor(encoding = "utf-8") {
        super(encoding);
      }
      emptyBuffer() {
        return _MessageBuffer.emptyBuffer;
      }
      fromString(value, encoding) {
        return Buffer.from(value, encoding);
      }
      toString(value, encoding) {
        if (value instanceof Buffer) {
          return value.toString(encoding);
        } else {
          return new util_1.TextDecoder(encoding).decode(value);
        }
      }
      asNative(buffer, length) {
        if (length === void 0) {
          return buffer instanceof Buffer ? buffer : Buffer.from(buffer);
        } else {
          return buffer instanceof Buffer ? buffer.slice(0, length) : Buffer.from(buffer.subarray(0, length));
        }
      }
      allocNative(length) {
        return Buffer.allocUnsafe(length);
      }
    };
    var ReadableStreamWrapper = class {
      stream;
      constructor(stream) {
        this.stream = stream;
      }
      onClose(listener) {
        this.stream.on("close", listener);
        return api_1.Disposable.create(() => this.stream.off("close", listener));
      }
      onError(listener) {
        this.stream.on("error", listener);
        return api_1.Disposable.create(() => this.stream.off("error", listener));
      }
      onEnd(listener) {
        this.stream.on("end", listener);
        return api_1.Disposable.create(() => this.stream.off("end", listener));
      }
      onData(listener) {
        this.stream.on("data", listener);
        return api_1.Disposable.create(() => this.stream.off("data", listener));
      }
    };
    var WritableStreamWrapper = class {
      stream;
      constructor(stream) {
        this.stream = stream;
      }
      onClose(listener) {
        this.stream.on("close", listener);
        return api_1.Disposable.create(() => this.stream.off("close", listener));
      }
      onError(listener) {
        this.stream.on("error", listener);
        return api_1.Disposable.create(() => this.stream.off("error", listener));
      }
      onEnd(listener) {
        this.stream.on("end", listener);
        return api_1.Disposable.create(() => this.stream.off("end", listener));
      }
      write(data, encoding) {
        return new Promise((resolve, reject) => {
          const callback = (error) => {
            if (error === void 0 || error === null) {
              resolve();
            } else {
              reject(error);
            }
          };
          if (typeof data === "string") {
            this.stream.write(data, encoding, callback);
          } else {
            this.stream.write(data, callback);
          }
        });
      }
      end() {
        this.stream.end();
      }
    };
    var _ril = Object.freeze({
      crypto: Object.freeze({
        randomUUID: () => (0, crypto_1.randomUUID)()
      }),
      messageBuffer: Object.freeze({
        create: (encoding) => new MessageBuffer(encoding)
      }),
      applicationJson: Object.freeze({
        encoder: Object.freeze({
          name: "application/json",
          encode: (msg, options) => {
            try {
              return Promise.resolve(Buffer.from(JSON.stringify(msg, void 0, 0), options.charset));
            } catch (err) {
              return Promise.reject(err);
            }
          }
        }),
        decoder: Object.freeze({
          name: "application/json",
          decode: (buffer, options) => {
            try {
              if (buffer instanceof Buffer) {
                return Promise.resolve(JSON.parse(buffer.toString(options.charset)));
              } else {
                return Promise.resolve(JSON.parse(new util_1.TextDecoder(options.charset).decode(buffer)));
              }
            } catch (err) {
              return Promise.reject(err);
            }
          }
        })
      }),
      stream: Object.freeze({
        asReadableStream: (stream) => new ReadableStreamWrapper(stream),
        asWritableStream: (stream) => new WritableStreamWrapper(stream)
      }),
      console,
      timer: Object.freeze({
        setTimeout(callback, ms, ...args) {
          const handle = setTimeout(callback, ms, ...args);
          return { dispose: () => clearTimeout(handle) };
        },
        setImmediate(callback, ...args) {
          const handle = setImmediate(callback, ...args);
          return { dispose: () => clearImmediate(handle) };
        },
        setInterval(callback, ms, ...args) {
          const handle = setInterval(callback, ms, ...args);
          return { dispose: () => clearInterval(handle) };
        }
      })
    });
    function RIL() {
      return _ril;
    }
    (function(RIL2) {
      function install() {
        api_1.RAL.install(_ril);
      }
      RIL2.install = install;
    })(RIL || (RIL = {}));
    exports.default = RIL;
  }
});

// node_modules/vscode-jsonrpc/lib/node/main.js
var require_main = __commonJS({
  "node_modules/vscode-jsonrpc/lib/node/main.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    }));
    var __setModuleDefault = exports && exports.__setModuleDefault || (Object.create ? (function(o, v) {
      Object.defineProperty(o, "default", { enumerable: true, value: v });
    }) : function(o, v) {
      o["default"] = v;
    });
    var __importStar = exports && exports.__importStar || /* @__PURE__ */ (function() {
      var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function(o2) {
          var ar = [];
          for (var k in o2) if (Object.prototype.hasOwnProperty.call(o2, k)) ar[ar.length] = k;
          return ar;
        };
        return ownKeys(o);
      };
      return function(mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) {
          for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        }
        __setModuleDefault(result, mod);
        return result;
      };
    })();
    var __exportStar = exports && exports.__exportStar || function(m, exports2) {
      for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports2, p)) __createBinding(exports2, m, p);
    };
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.StreamMessageWriter = exports.StreamMessageReader = exports.SocketMessageWriter = exports.SocketMessageReader = exports.PortMessageWriter = exports.PortMessageReader = exports.IPCMessageWriter = exports.IPCMessageReader = void 0;
    exports.generateRandomPipeName = generateRandomPipeName;
    exports.createClientPipeTransport = createClientPipeTransport;
    exports.createServerPipeTransport = createServerPipeTransport;
    exports.createClientSocketTransport = createClientSocketTransport;
    exports.createServerSocketTransport = createServerSocketTransport;
    exports.createMessageConnection = createMessageConnection3;
    var ril_1 = __importDefault(require_ril());
    ril_1.default.install();
    var path18 = __importStar(__require("path"));
    var os6 = __importStar(__require("os"));
    var fs = __importStar(__require("fs"));
    var crypto_1 = __require("crypto");
    var net_1 = __require("net");
    var api_1 = require_api();
    __exportStar(require_api(), exports);
    var IPCMessageReader = class extends api_1.AbstractMessageReader {
      process;
      constructor(process2) {
        super();
        this.process = process2;
        const eventEmitter = this.process;
        eventEmitter.on("error", (error) => this.fireError(error));
        eventEmitter.on("close", () => this.fireClose());
      }
      listen(callback) {
        this.process.on("message", callback);
        return api_1.Disposable.create(() => this.process.off("message", callback));
      }
    };
    exports.IPCMessageReader = IPCMessageReader;
    var IPCMessageWriter = class extends api_1.AbstractMessageWriter {
      process;
      errorCount;
      constructor(process2) {
        super();
        this.process = process2;
        this.errorCount = 0;
        const eventEmitter = this.process;
        eventEmitter.on("error", (error) => this.fireError(error));
        eventEmitter.on("close", () => this.fireClose());
      }
      write(msg) {
        try {
          if (typeof this.process.send === "function") {
            this.process.send(msg, void 0, void 0, (error) => {
              if (error) {
                this.errorCount++;
                this.handleError(error, msg);
              } else {
                this.errorCount = 0;
              }
            });
          }
          return Promise.resolve();
        } catch (error) {
          this.handleError(error, msg);
          return Promise.reject(error);
        }
      }
      handleError(error, msg) {
        this.errorCount++;
        this.fireError(error, msg, this.errorCount);
      }
      end() {
      }
    };
    exports.IPCMessageWriter = IPCMessageWriter;
    var PortMessageReader = class extends api_1.AbstractMessageReader {
      onData;
      constructor(port) {
        super();
        this.onData = new api_1.Emitter();
        port.on("close", () => this.fireClose());
        port.on("error", (error) => this.fireError(error));
        port.on("message", (message) => {
          this.onData.fire(message);
        });
      }
      listen(callback) {
        return this.onData.event(callback);
      }
    };
    exports.PortMessageReader = PortMessageReader;
    var PortMessageWriter = class extends api_1.AbstractMessageWriter {
      port;
      errorCount;
      constructor(port) {
        super();
        this.port = port;
        this.errorCount = 0;
        port.on("close", () => this.fireClose());
        port.on("error", (error) => this.fireError(error));
      }
      write(msg) {
        try {
          this.port.postMessage(msg);
          return Promise.resolve();
        } catch (error) {
          this.handleError(error, msg);
          return Promise.reject(error);
        }
      }
      handleError(error, msg) {
        this.errorCount++;
        this.fireError(error, msg, this.errorCount);
      }
      end() {
      }
    };
    exports.PortMessageWriter = PortMessageWriter;
    var SocketMessageReader2 = class extends api_1.ReadableStreamMessageReader {
      constructor(socket, encoding = "utf-8") {
        super((0, ril_1.default)().stream.asReadableStream(socket), encoding);
      }
    };
    exports.SocketMessageReader = SocketMessageReader2;
    var SocketMessageWriter2 = class extends api_1.WriteableStreamMessageWriter {
      socket;
      constructor(socket, options) {
        super((0, ril_1.default)().stream.asWritableStream(socket), options);
        this.socket = socket;
      }
      dispose() {
        super.dispose();
        this.socket.destroy();
      }
    };
    exports.SocketMessageWriter = SocketMessageWriter2;
    var StreamMessageReader3 = class extends api_1.ReadableStreamMessageReader {
      constructor(readable, encoding) {
        super((0, ril_1.default)().stream.asReadableStream(readable), encoding);
      }
    };
    exports.StreamMessageReader = StreamMessageReader3;
    var StreamMessageWriter3 = class extends api_1.WriteableStreamMessageWriter {
      constructor(writable, options) {
        super((0, ril_1.default)().stream.asWritableStream(writable), options);
      }
    };
    exports.StreamMessageWriter = StreamMessageWriter3;
    var XDG_RUNTIME_DIR = process.env["XDG_RUNTIME_DIR"];
    var safeIpcPathLengths = /* @__PURE__ */ new Map([
      ["linux", 107],
      ["darwin", 102]
    ]);
    function generateRandomPipeName() {
      if (process.platform === "win32") {
        return `\\\\.\\pipe\\lsp-${(0, crypto_1.randomBytes)(16).toString("hex")}-sock`;
      }
      let randomLength = 32;
      const fixedLength = "/lsp-.sock".length;
      const tmpDir = fs.realpathSync(XDG_RUNTIME_DIR ?? os6.tmpdir());
      const limit = safeIpcPathLengths.get(process.platform);
      if (limit !== void 0) {
        randomLength = Math.min(limit - tmpDir.length - fixedLength, randomLength);
      }
      if (randomLength < 16) {
        throw new Error(`Unable to generate a random pipe name with ${randomLength} characters.`);
      }
      const randomSuffix = (0, crypto_1.randomBytes)(Math.floor(randomLength / 2)).toString("hex");
      return path18.join(tmpDir, `lsp-${randomSuffix}.sock`);
    }
    function createClientPipeTransport(pipeName, encoding = "utf-8") {
      let connectResolve;
      const connected = new Promise((resolve, _reject) => {
        connectResolve = resolve;
      });
      return new Promise((resolve, reject) => {
        const server = (0, net_1.createServer)((socket) => {
          server.close();
          connectResolve([
            new SocketMessageReader2(socket, encoding),
            new SocketMessageWriter2(socket, encoding)
          ]);
        });
        server.on("error", reject);
        server.listen(pipeName, () => {
          server.removeListener("error", reject);
          resolve({
            onConnected: () => {
              return connected;
            },
            close: () => {
              server.close();
            }
          });
        });
      });
    }
    function createServerPipeTransport(pipeName, encoding = "utf-8") {
      const socket = (0, net_1.createConnection)(pipeName);
      return [
        new SocketMessageReader2(socket, encoding),
        new SocketMessageWriter2(socket, encoding)
      ];
    }
    function createClientSocketTransport(port, encoding = "utf-8") {
      let connectResolve;
      const connected = new Promise((resolve, _reject) => {
        connectResolve = resolve;
      });
      return new Promise((resolve, reject) => {
        const server = (0, net_1.createServer)((socket) => {
          server.close();
          connectResolve([
            new SocketMessageReader2(socket, encoding),
            new SocketMessageWriter2(socket, encoding)
          ]);
        });
        server.on("error", reject);
        server.listen(port, "127.0.0.1", () => {
          server.removeListener("error", reject);
          const address = server.address();
          if (address === null || typeof address === "string") {
            reject(new Error(`Unexpected server address: ${address}`));
            return;
          }
          const boundPort = address.port;
          resolve({
            port: () => boundPort,
            onConnected: () => {
              return connected;
            },
            close: () => {
              server.close();
            }
          });
        });
      });
    }
    function createServerSocketTransport(port, encoding = "utf-8") {
      const socket = (0, net_1.createConnection)(port, "127.0.0.1");
      return [
        new SocketMessageReader2(socket, encoding),
        new SocketMessageWriter2(socket, encoding)
      ];
    }
    function isReadableStream(value) {
      const candidate = value;
      return candidate.read !== void 0 && candidate.addListener !== void 0;
    }
    function isWritableStream(value) {
      const candidate = value;
      return candidate.write !== void 0 && candidate.addListener !== void 0;
    }
    function createMessageConnection3(input, output, logger, options) {
      if (!logger) {
        logger = api_1.NullLogger;
      }
      const reader = isReadableStream(input) ? new StreamMessageReader3(input) : input;
      const writer = isWritableStream(output) ? new StreamMessageWriter3(output) : output;
      if (api_1.ConnectionStrategy.is(options)) {
        options = { connectionStrategy: options };
      }
      return (0, api_1.createMessageConnection)(reader, writer, logger, options);
    }
  }
});

// node_modules/xmlchars/xml/1.0/ed5.js
var require_ed5 = __commonJS({
  "node_modules/xmlchars/xml/1.0/ed5.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.CHAR = "	\n\r -\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}";
    exports.S = " 	\r\n";
    exports.NAME_START_CHAR = ":A-Z_a-z\xC0-\xD6\xD8-\xF6\xF8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\u{10000}-\u{EFFFF}";
    exports.NAME_CHAR = "-" + exports.NAME_START_CHAR + ".0-9\xB7\u0300-\u036F\u203F-\u2040";
    exports.CHAR_RE = new RegExp("^[" + exports.CHAR + "]$", "u");
    exports.S_RE = new RegExp("^[" + exports.S + "]+$", "u");
    exports.NAME_START_CHAR_RE = new RegExp("^[" + exports.NAME_START_CHAR + "]$", "u");
    exports.NAME_CHAR_RE = new RegExp("^[" + exports.NAME_CHAR + "]$", "u");
    exports.NAME_RE = new RegExp("^[" + exports.NAME_START_CHAR + "][" + exports.NAME_CHAR + "]*$", "u");
    exports.NMTOKEN_RE = new RegExp("^[" + exports.NAME_CHAR + "]+$", "u");
    var TAB = 9;
    var NL = 10;
    var CR = 13;
    var SPACE = 32;
    exports.S_LIST = [SPACE, NL, CR, TAB];
    function isChar(c) {
      return c >= SPACE && c <= 55295 || c === NL || c === CR || c === TAB || c >= 57344 && c <= 65533 || c >= 65536 && c <= 1114111;
    }
    exports.isChar = isChar;
    function isS(c) {
      return c === SPACE || c === NL || c === CR || c === TAB;
    }
    exports.isS = isS;
    function isNameStartChar(c) {
      return c >= 65 && c <= 90 || c >= 97 && c <= 122 || c === 58 || c === 95 || c === 8204 || c === 8205 || c >= 192 && c <= 214 || c >= 216 && c <= 246 || c >= 248 && c <= 767 || c >= 880 && c <= 893 || c >= 895 && c <= 8191 || c >= 8304 && c <= 8591 || c >= 11264 && c <= 12271 || c >= 12289 && c <= 55295 || c >= 63744 && c <= 64975 || c >= 65008 && c <= 65533 || c >= 65536 && c <= 983039;
    }
    exports.isNameStartChar = isNameStartChar;
    function isNameChar(c) {
      return isNameStartChar(c) || c >= 48 && c <= 57 || c === 45 || c === 46 || c === 183 || c >= 768 && c <= 879 || c >= 8255 && c <= 8256;
    }
    exports.isNameChar = isNameChar;
  }
});

// node_modules/xmlchars/xml/1.1/ed2.js
var require_ed2 = __commonJS({
  "node_modules/xmlchars/xml/1.1/ed2.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.CHAR = "-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}";
    exports.RESTRICTED_CHAR = "-\b\v\f-\x7F-\x84\x86-\x9F";
    exports.S = " 	\r\n";
    exports.NAME_START_CHAR = ":A-Z_a-z\xC0-\xD6\xD8-\xF6\xF8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\u{10000}-\u{EFFFF}";
    exports.NAME_CHAR = "-" + exports.NAME_START_CHAR + ".0-9\xB7\u0300-\u036F\u203F-\u2040";
    exports.CHAR_RE = new RegExp("^[" + exports.CHAR + "]$", "u");
    exports.RESTRICTED_CHAR_RE = new RegExp("^[" + exports.RESTRICTED_CHAR + "]$", "u");
    exports.S_RE = new RegExp("^[" + exports.S + "]+$", "u");
    exports.NAME_START_CHAR_RE = new RegExp("^[" + exports.NAME_START_CHAR + "]$", "u");
    exports.NAME_CHAR_RE = new RegExp("^[" + exports.NAME_CHAR + "]$", "u");
    exports.NAME_RE = new RegExp("^[" + exports.NAME_START_CHAR + "][" + exports.NAME_CHAR + "]*$", "u");
    exports.NMTOKEN_RE = new RegExp("^[" + exports.NAME_CHAR + "]+$", "u");
    var TAB = 9;
    var NL = 10;
    var CR = 13;
    var SPACE = 32;
    exports.S_LIST = [SPACE, NL, CR, TAB];
    function isChar(c) {
      return c >= 1 && c <= 55295 || c >= 57344 && c <= 65533 || c >= 65536 && c <= 1114111;
    }
    exports.isChar = isChar;
    function isRestrictedChar(c) {
      return c >= 1 && c <= 8 || c === 11 || c === 12 || c >= 14 && c <= 31 || c >= 127 && c <= 132 || c >= 134 && c <= 159;
    }
    exports.isRestrictedChar = isRestrictedChar;
    function isCharAndNotRestricted(c) {
      return c === 9 || c === 10 || c === 13 || c > 31 && c < 127 || c === 133 || c > 159 && c <= 55295 || c >= 57344 && c <= 65533 || c >= 65536 && c <= 1114111;
    }
    exports.isCharAndNotRestricted = isCharAndNotRestricted;
    function isS(c) {
      return c === SPACE || c === NL || c === CR || c === TAB;
    }
    exports.isS = isS;
    function isNameStartChar(c) {
      return c >= 65 && c <= 90 || c >= 97 && c <= 122 || c === 58 || c === 95 || c === 8204 || c === 8205 || c >= 192 && c <= 214 || c >= 216 && c <= 246 || c >= 248 && c <= 767 || c >= 880 && c <= 893 || c >= 895 && c <= 8191 || c >= 8304 && c <= 8591 || c >= 11264 && c <= 12271 || c >= 12289 && c <= 55295 || c >= 63744 && c <= 64975 || c >= 65008 && c <= 65533 || c >= 65536 && c <= 983039;
    }
    exports.isNameStartChar = isNameStartChar;
    function isNameChar(c) {
      return isNameStartChar(c) || c >= 48 && c <= 57 || c === 45 || c === 46 || c === 183 || c >= 768 && c <= 879 || c >= 8255 && c <= 8256;
    }
    exports.isNameChar = isNameChar;
  }
});

// node_modules/xmlchars/xmlns/1.0/ed3.js
var require_ed3 = __commonJS({
  "node_modules/xmlchars/xmlns/1.0/ed3.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.NC_NAME_START_CHAR = "A-Z_a-z\xC0-\xD6\xD8-\xF6\xF8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\u{10000}-\u{EFFFF}";
    exports.NC_NAME_CHAR = "-" + exports.NC_NAME_START_CHAR + ".0-9\xB7\u0300-\u036F\u203F-\u2040";
    exports.NC_NAME_START_CHAR_RE = new RegExp("^[" + exports.NC_NAME_START_CHAR + "]$", "u");
    exports.NC_NAME_CHAR_RE = new RegExp("^[" + exports.NC_NAME_CHAR + "]$", "u");
    exports.NC_NAME_RE = new RegExp("^[" + exports.NC_NAME_START_CHAR + "][" + exports.NC_NAME_CHAR + "]*$", "u");
    function isNCNameStartChar(c) {
      return c >= 65 && c <= 90 || c === 95 || c >= 97 && c <= 122 || c >= 192 && c <= 214 || c >= 216 && c <= 246 || c >= 248 && c <= 767 || c >= 880 && c <= 893 || c >= 895 && c <= 8191 || c >= 8204 && c <= 8205 || c >= 8304 && c <= 8591 || c >= 11264 && c <= 12271 || c >= 12289 && c <= 55295 || c >= 63744 && c <= 64975 || c >= 65008 && c <= 65533 || c >= 65536 && c <= 983039;
    }
    exports.isNCNameStartChar = isNCNameStartChar;
    function isNCNameChar(c) {
      return isNCNameStartChar(c) || (c === 45 || c === 46 || c >= 48 && c <= 57 || c === 183 || c >= 768 && c <= 879 || c >= 8255 && c <= 8256);
    }
    exports.isNCNameChar = isNCNameChar;
  }
});

// node_modules/saxes/saxes.js
var require_saxes = __commonJS({
  "node_modules/saxes/saxes.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.SaxesParser = exports.EVENTS = void 0;
    var ed5 = require_ed5();
    var ed2 = require_ed2();
    var NSed3 = require_ed3();
    var isS = ed5.isS;
    var isChar10 = ed5.isChar;
    var isNameStartChar = ed5.isNameStartChar;
    var isNameChar = ed5.isNameChar;
    var S_LIST = ed5.S_LIST;
    var NAME_RE = ed5.NAME_RE;
    var isChar11 = ed2.isChar;
    var isNCNameStartChar = NSed3.isNCNameStartChar;
    var isNCNameChar = NSed3.isNCNameChar;
    var NC_NAME_RE = NSed3.NC_NAME_RE;
    var XML_NAMESPACE = "http://www.w3.org/XML/1998/namespace";
    var XMLNS_NAMESPACE = "http://www.w3.org/2000/xmlns/";
    var rootNS = {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment
      __proto__: null,
      xml: XML_NAMESPACE,
      xmlns: XMLNS_NAMESPACE
    };
    var XML_ENTITIES = {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment
      __proto__: null,
      amp: "&",
      gt: ">",
      lt: "<",
      quot: '"',
      apos: "'"
    };
    var EOC = -1;
    var NL_LIKE = -2;
    var S_BEGIN = 0;
    var S_BEGIN_WHITESPACE = 1;
    var S_DOCTYPE = 2;
    var S_DOCTYPE_QUOTE = 3;
    var S_DTD = 4;
    var S_DTD_QUOTED = 5;
    var S_DTD_OPEN_WAKA = 6;
    var S_DTD_OPEN_WAKA_BANG = 7;
    var S_DTD_COMMENT = 8;
    var S_DTD_COMMENT_ENDING = 9;
    var S_DTD_COMMENT_ENDED = 10;
    var S_DTD_PI = 11;
    var S_DTD_PI_ENDING = 12;
    var S_TEXT = 13;
    var S_ENTITY = 14;
    var S_OPEN_WAKA = 15;
    var S_OPEN_WAKA_BANG = 16;
    var S_COMMENT = 17;
    var S_COMMENT_ENDING = 18;
    var S_COMMENT_ENDED = 19;
    var S_CDATA = 20;
    var S_CDATA_ENDING = 21;
    var S_CDATA_ENDING_2 = 22;
    var S_PI_FIRST_CHAR = 23;
    var S_PI_REST = 24;
    var S_PI_BODY = 25;
    var S_PI_ENDING = 26;
    var S_XML_DECL_NAME_START = 27;
    var S_XML_DECL_NAME = 28;
    var S_XML_DECL_EQ = 29;
    var S_XML_DECL_VALUE_START = 30;
    var S_XML_DECL_VALUE = 31;
    var S_XML_DECL_SEPARATOR = 32;
    var S_XML_DECL_ENDING = 33;
    var S_OPEN_TAG = 34;
    var S_OPEN_TAG_SLASH = 35;
    var S_ATTRIB = 36;
    var S_ATTRIB_NAME = 37;
    var S_ATTRIB_NAME_SAW_WHITE = 38;
    var S_ATTRIB_VALUE = 39;
    var S_ATTRIB_VALUE_QUOTED = 40;
    var S_ATTRIB_VALUE_CLOSED = 41;
    var S_ATTRIB_VALUE_UNQUOTED = 42;
    var S_CLOSE_TAG = 43;
    var S_CLOSE_TAG_SAW_WHITE = 44;
    var TAB = 9;
    var NL = 10;
    var CR = 13;
    var SPACE = 32;
    var BANG = 33;
    var DQUOTE = 34;
    var AMP = 38;
    var SQUOTE = 39;
    var MINUS = 45;
    var FORWARD_SLASH = 47;
    var SEMICOLON = 59;
    var LESS = 60;
    var EQUAL = 61;
    var GREATER = 62;
    var QUESTION = 63;
    var OPEN_BRACKET = 91;
    var CLOSE_BRACKET = 93;
    var NEL = 133;
    var LS = 8232;
    var isQuote = (c) => c === DQUOTE || c === SQUOTE;
    var QUOTES = [DQUOTE, SQUOTE];
    var DOCTYPE_TERMINATOR = [...QUOTES, OPEN_BRACKET, GREATER];
    var DTD_TERMINATOR = [...QUOTES, LESS, CLOSE_BRACKET];
    var XML_DECL_NAME_TERMINATOR = [EQUAL, QUESTION, ...S_LIST];
    var ATTRIB_VALUE_UNQUOTED_TERMINATOR = [...S_LIST, GREATER, AMP, LESS];
    function nsPairCheck(parser, prefix, uri) {
      switch (prefix) {
        case "xml":
          if (uri !== XML_NAMESPACE) {
            parser.fail(`xml prefix must be bound to ${XML_NAMESPACE}.`);
          }
          break;
        case "xmlns":
          if (uri !== XMLNS_NAMESPACE) {
            parser.fail(`xmlns prefix must be bound to ${XMLNS_NAMESPACE}.`);
          }
          break;
        default:
      }
      switch (uri) {
        case XMLNS_NAMESPACE:
          parser.fail(prefix === "" ? `the default namespace may not be set to ${uri}.` : `may not assign a prefix (even "xmlns") to the URI ${XMLNS_NAMESPACE}.`);
          break;
        case XML_NAMESPACE:
          switch (prefix) {
            case "xml":
              break;
            case "":
              parser.fail(`the default namespace may not be set to ${uri}.`);
              break;
            default:
              parser.fail("may not assign the xml namespace to another prefix.");
          }
          break;
        default:
      }
    }
    function nsMappingCheck(parser, mapping) {
      for (const local of Object.keys(mapping)) {
        nsPairCheck(parser, local, mapping[local]);
      }
    }
    var isNCName = (name) => NC_NAME_RE.test(name);
    var isName = (name) => NAME_RE.test(name);
    var FORBIDDEN_START = 0;
    var FORBIDDEN_BRACKET = 1;
    var FORBIDDEN_BRACKET_BRACKET = 2;
    exports.EVENTS = [
      "xmldecl",
      "text",
      "processinginstruction",
      "doctype",
      "comment",
      "opentagstart",
      "attribute",
      "opentag",
      "closetag",
      "cdata",
      "error",
      "end",
      "ready"
    ];
    var EVENT_NAME_TO_HANDLER_NAME = {
      xmldecl: "xmldeclHandler",
      text: "textHandler",
      processinginstruction: "piHandler",
      doctype: "doctypeHandler",
      comment: "commentHandler",
      opentagstart: "openTagStartHandler",
      attribute: "attributeHandler",
      opentag: "openTagHandler",
      closetag: "closeTagHandler",
      cdata: "cdataHandler",
      error: "errorHandler",
      end: "endHandler",
      ready: "readyHandler"
    };
    var SaxesParser3 = class {
      /**
       * @param opt The parser options.
       */
      constructor(opt) {
        this.opt = opt !== null && opt !== void 0 ? opt : {};
        this.fragmentOpt = !!this.opt.fragment;
        const xmlnsOpt = this.xmlnsOpt = !!this.opt.xmlns;
        this.trackPosition = this.opt.position !== false;
        this.fileName = this.opt.fileName;
        if (xmlnsOpt) {
          this.nameStartCheck = isNCNameStartChar;
          this.nameCheck = isNCNameChar;
          this.isName = isNCName;
          this.processAttribs = this.processAttribsNS;
          this.pushAttrib = this.pushAttribNS;
          this.ns = Object.assign({ __proto__: null }, rootNS);
          const additional = this.opt.additionalNamespaces;
          if (additional != null) {
            nsMappingCheck(this, additional);
            Object.assign(this.ns, additional);
          }
        } else {
          this.nameStartCheck = isNameStartChar;
          this.nameCheck = isNameChar;
          this.isName = isName;
          this.processAttribs = this.processAttribsPlain;
          this.pushAttrib = this.pushAttribPlain;
        }
        this.stateTable = [
          /* eslint-disable @typescript-eslint/unbound-method */
          this.sBegin,
          this.sBeginWhitespace,
          this.sDoctype,
          this.sDoctypeQuote,
          this.sDTD,
          this.sDTDQuoted,
          this.sDTDOpenWaka,
          this.sDTDOpenWakaBang,
          this.sDTDComment,
          this.sDTDCommentEnding,
          this.sDTDCommentEnded,
          this.sDTDPI,
          this.sDTDPIEnding,
          this.sText,
          this.sEntity,
          this.sOpenWaka,
          this.sOpenWakaBang,
          this.sComment,
          this.sCommentEnding,
          this.sCommentEnded,
          this.sCData,
          this.sCDataEnding,
          this.sCDataEnding2,
          this.sPIFirstChar,
          this.sPIRest,
          this.sPIBody,
          this.sPIEnding,
          this.sXMLDeclNameStart,
          this.sXMLDeclName,
          this.sXMLDeclEq,
          this.sXMLDeclValueStart,
          this.sXMLDeclValue,
          this.sXMLDeclSeparator,
          this.sXMLDeclEnding,
          this.sOpenTag,
          this.sOpenTagSlash,
          this.sAttrib,
          this.sAttribName,
          this.sAttribNameSawWhite,
          this.sAttribValue,
          this.sAttribValueQuoted,
          this.sAttribValueClosed,
          this.sAttribValueUnquoted,
          this.sCloseTag,
          this.sCloseTagSawWhite
          /* eslint-enable @typescript-eslint/unbound-method */
        ];
        this._init();
      }
      /**
       * Indicates whether or not the parser is closed. If ``true``, wait for
       * the ``ready`` event to write again.
       */
      get closed() {
        return this._closed;
      }
      _init() {
        var _a;
        this.openWakaBang = "";
        this.text = "";
        this.name = "";
        this.piTarget = "";
        this.entity = "";
        this.q = null;
        this.tags = [];
        this.tag = null;
        this.topNS = null;
        this.chunk = "";
        this.chunkPosition = 0;
        this.i = 0;
        this.prevI = 0;
        this.carriedFromPrevious = void 0;
        this.forbiddenState = FORBIDDEN_START;
        this.attribList = [];
        const { fragmentOpt } = this;
        this.state = fragmentOpt ? S_TEXT : S_BEGIN;
        this.reportedTextBeforeRoot = this.reportedTextAfterRoot = this.closedRoot = this.sawRoot = fragmentOpt;
        this.xmlDeclPossible = !fragmentOpt;
        this.xmlDeclExpects = ["version"];
        this.entityReturnState = void 0;
        let { defaultXMLVersion } = this.opt;
        if (defaultXMLVersion === void 0) {
          if (this.opt.forceXMLVersion === true) {
            throw new Error("forceXMLVersion set but defaultXMLVersion is not set");
          }
          defaultXMLVersion = "1.0";
        }
        this.setXMLVersion(defaultXMLVersion);
        this.positionAtNewLine = 0;
        this.doctype = false;
        this._closed = false;
        this.xmlDecl = {
          version: void 0,
          encoding: void 0,
          standalone: void 0
        };
        this.line = 1;
        this.column = 0;
        this.ENTITIES = Object.create(XML_ENTITIES);
        (_a = this.readyHandler) === null || _a === void 0 ? void 0 : _a.call(this);
      }
      /**
       * The stream position the parser is currently looking at. This field is
       * zero-based.
       *
       * This field is not based on counting Unicode characters but is to be
       * interpreted as a plain index into a JavaScript string.
       */
      get position() {
        return this.chunkPosition + this.i;
      }
      /**
       * The column number of the next character to be read by the parser.  *
       * This field is zero-based. (The first column in a line is 0.)
       *
       * This field reports the index at which the next character would be in the
       * line if the line were represented as a JavaScript string.  Note that this
       * *can* be different to a count based on the number of *Unicode characters*
       * due to how JavaScript handles astral plane characters.
       *
       * See [[column]] for a number that corresponds to a count of Unicode
       * characters.
       */
      get columnIndex() {
        return this.position - this.positionAtNewLine;
      }
      /**
       * Set an event listener on an event. The parser supports one handler per
       * event type. If you try to set an event handler over an existing handler,
       * the old handler is silently overwritten.
       *
       * @param name The event to listen to.
       *
       * @param handler The handler to set.
       */
      on(name, handler) {
        this[EVENT_NAME_TO_HANDLER_NAME[name]] = handler;
      }
      /**
       * Unset an event handler.
       *
       * @parma name The event to stop listening to.
       */
      off(name) {
        this[EVENT_NAME_TO_HANDLER_NAME[name]] = void 0;
      }
      /**
       * Make an error object. The error object will have a message that contains
       * the ``fileName`` option passed at the creation of the parser. If position
       * tracking was turned on, it will also have line and column number
       * information.
       *
       * @param message The message describing the error to report.
       *
       * @returns An error object with a properly formatted message.
       */
      makeError(message) {
        var _a;
        let msg = (_a = this.fileName) !== null && _a !== void 0 ? _a : "";
        if (this.trackPosition) {
          if (msg.length > 0) {
            msg += ":";
          }
          msg += `${this.line}:${this.column}`;
        }
        if (msg.length > 0) {
          msg += ": ";
        }
        return new Error(msg + message);
      }
      /**
       * Report a parsing error. This method is made public so that client code may
       * check for issues that are outside the scope of this project and can report
       * errors.
       *
       * @param message The error to report.
       *
       * @returns this
       */
      fail(message) {
        const err = this.makeError(message);
        const handler = this.errorHandler;
        if (handler === void 0) {
          throw err;
        } else {
          handler(err);
        }
        return this;
      }
      /**
       * Write a XML data to the parser.
       *
       * @param chunk The XML data to write.
       *
       * @returns this
       */
      // We do need object for the type here. Yes, it often causes problems
      // but not in this case.
      write(chunk) {
        if (this.closed) {
          return this.fail("cannot write after close; assign an onready handler.");
        }
        let end = false;
        if (chunk === null) {
          end = true;
          chunk = "";
        } else if (typeof chunk === "object") {
          chunk = chunk.toString();
        }
        if (this.carriedFromPrevious !== void 0) {
          chunk = `${this.carriedFromPrevious}${chunk}`;
          this.carriedFromPrevious = void 0;
        }
        let limit = chunk.length;
        const lastCode = chunk.charCodeAt(limit - 1);
        if (!end && // A trailing CR or surrogate must be carried over to the next
        // chunk.
        (lastCode === CR || lastCode >= 55296 && lastCode <= 56319)) {
          this.carriedFromPrevious = chunk[limit - 1];
          limit--;
          chunk = chunk.slice(0, limit);
        }
        const { stateTable } = this;
        this.chunk = chunk;
        this.i = 0;
        while (this.i < limit) {
          stateTable[this.state].call(this);
        }
        this.chunkPosition += limit;
        return end ? this.end() : this;
      }
      /**
       * Close the current stream. Perform final well-formedness checks and reset
       * the parser tstate.
       *
       * @returns this
       */
      close() {
        return this.write(null);
      }
      /**
       * Get a single code point out of the current chunk. This updates the current
       * position if we do position tracking.
       *
       * This is the algorithm to use for XML 1.0.
       *
       * @returns The character read.
       */
      getCode10() {
        const { chunk, i } = this;
        this.prevI = i;
        this.i = i + 1;
        if (i >= chunk.length) {
          return EOC;
        }
        const code = chunk.charCodeAt(i);
        this.column++;
        if (code < 55296) {
          if (code >= SPACE || code === TAB) {
            return code;
          }
          switch (code) {
            case NL:
              this.line++;
              this.column = 0;
              this.positionAtNewLine = this.position;
              return NL;
            case CR:
              if (chunk.charCodeAt(i + 1) === NL) {
                this.i = i + 2;
              }
              this.line++;
              this.column = 0;
              this.positionAtNewLine = this.position;
              return NL_LIKE;
            default:
              this.fail("disallowed character.");
              return code;
          }
        }
        if (code > 56319) {
          if (!(code >= 57344 && code <= 65533)) {
            this.fail("disallowed character.");
          }
          return code;
        }
        const final = 65536 + (code - 55296) * 1024 + (chunk.charCodeAt(i + 1) - 56320);
        this.i = i + 2;
        if (final > 1114111) {
          this.fail("disallowed character.");
        }
        return final;
      }
      /**
       * Get a single code point out of the current chunk. This updates the current
       * position if we do position tracking.
       *
       * This is the algorithm to use for XML 1.1.
       *
       * @returns {number} The character read.
       */
      getCode11() {
        const { chunk, i } = this;
        this.prevI = i;
        this.i = i + 1;
        if (i >= chunk.length) {
          return EOC;
        }
        const code = chunk.charCodeAt(i);
        this.column++;
        if (code < 55296) {
          if (code > 31 && code < 127 || code > 159 && code !== LS || code === TAB) {
            return code;
          }
          switch (code) {
            case NL:
              this.line++;
              this.column = 0;
              this.positionAtNewLine = this.position;
              return NL;
            case CR: {
              const next = chunk.charCodeAt(i + 1);
              if (next === NL || next === NEL) {
                this.i = i + 2;
              }
            }
            /* yes, fall through */
            case NEL:
            // 0x85
            case LS:
              this.line++;
              this.column = 0;
              this.positionAtNewLine = this.position;
              return NL_LIKE;
            default:
              this.fail("disallowed character.");
              return code;
          }
        }
        if (code > 56319) {
          if (!(code >= 57344 && code <= 65533)) {
            this.fail("disallowed character.");
          }
          return code;
        }
        const final = 65536 + (code - 55296) * 1024 + (chunk.charCodeAt(i + 1) - 56320);
        this.i = i + 2;
        if (final > 1114111) {
          this.fail("disallowed character.");
        }
        return final;
      }
      /**
       * Like ``getCode`` but with the return value normalized so that ``NL`` is
       * returned for ``NL_LIKE``.
       */
      getCodeNorm() {
        const c = this.getCode();
        return c === NL_LIKE ? NL : c;
      }
      unget() {
        this.i = this.prevI;
        this.column--;
      }
      /**
       * Capture characters into a buffer until encountering one of a set of
       * characters.
       *
       * @param chars An array of codepoints. Encountering a character in the array
       * ends the capture. (``chars`` may safely contain ``NL``.)
       *
       * @return The character code that made the capture end, or ``EOC`` if we hit
       * the end of the chunk. The return value cannot be NL_LIKE: NL is returned
       * instead.
       */
      captureTo(chars) {
        let { i: start } = this;
        const { chunk } = this;
        while (true) {
          const c = this.getCode();
          const isNLLike = c === NL_LIKE;
          const final = isNLLike ? NL : c;
          if (final === EOC || chars.includes(final)) {
            this.text += chunk.slice(start, this.prevI);
            return final;
          }
          if (isNLLike) {
            this.text += `${chunk.slice(start, this.prevI)}
`;
            start = this.i;
          }
        }
      }
      /**
       * Capture characters into a buffer until encountering a character.
       *
       * @param char The codepoint that ends the capture. **NOTE ``char`` MAY NOT
       * CONTAIN ``NL``.** Passing ``NL`` will result in buggy behavior.
       *
       * @return ``true`` if we ran into the character. Otherwise, we ran into the
       * end of the current chunk.
       */
      captureToChar(char) {
        let { i: start } = this;
        const { chunk } = this;
        while (true) {
          let c = this.getCode();
          switch (c) {
            case NL_LIKE:
              this.text += `${chunk.slice(start, this.prevI)}
`;
              start = this.i;
              c = NL;
              break;
            case EOC:
              this.text += chunk.slice(start);
              return false;
            default:
          }
          if (c === char) {
            this.text += chunk.slice(start, this.prevI);
            return true;
          }
        }
      }
      /**
       * Capture characters that satisfy ``isNameChar`` into the ``name`` field of
       * this parser.
       *
       * @return The character code that made the test fail, or ``EOC`` if we hit
       * the end of the chunk. The return value cannot be NL_LIKE: NL is returned
       * instead.
       */
      captureNameChars() {
        const { chunk, i: start } = this;
        while (true) {
          const c = this.getCode();
          if (c === EOC) {
            this.name += chunk.slice(start);
            return EOC;
          }
          if (!isNameChar(c)) {
            this.name += chunk.slice(start, this.prevI);
            return c === NL_LIKE ? NL : c;
          }
        }
      }
      /**
       * Skip white spaces.
       *
       * @return The character that ended the skip, or ``EOC`` if we hit
       * the end of the chunk. The return value cannot be NL_LIKE: NL is returned
       * instead.
       */
      skipSpaces() {
        while (true) {
          const c = this.getCodeNorm();
          if (c === EOC || !isS(c)) {
            return c;
          }
        }
      }
      setXMLVersion(version) {
        this.currentXMLVersion = version;
        if (version === "1.0") {
          this.isChar = isChar10;
          this.getCode = this.getCode10;
        } else {
          this.isChar = isChar11;
          this.getCode = this.getCode11;
        }
      }
      // STATE ENGINE METHODS
      // This needs to be a state separate from S_BEGIN_WHITESPACE because we want
      // to be sure never to come back to this state later.
      sBegin() {
        if (this.chunk.charCodeAt(0) === 65279) {
          this.i++;
          this.column++;
        }
        this.state = S_BEGIN_WHITESPACE;
      }
      sBeginWhitespace() {
        const iBefore = this.i;
        const c = this.skipSpaces();
        if (this.prevI !== iBefore) {
          this.xmlDeclPossible = false;
        }
        switch (c) {
          case LESS:
            this.state = S_OPEN_WAKA;
            if (this.text.length !== 0) {
              throw new Error("no-empty text at start");
            }
            break;
          case EOC:
            break;
          default:
            this.unget();
            this.state = S_TEXT;
            this.xmlDeclPossible = false;
        }
      }
      sDoctype() {
        var _a;
        const c = this.captureTo(DOCTYPE_TERMINATOR);
        switch (c) {
          case GREATER: {
            (_a = this.doctypeHandler) === null || _a === void 0 ? void 0 : _a.call(this, this.text);
            this.text = "";
            this.state = S_TEXT;
            this.doctype = true;
            break;
          }
          case EOC:
            break;
          default:
            this.text += String.fromCodePoint(c);
            if (c === OPEN_BRACKET) {
              this.state = S_DTD;
            } else if (isQuote(c)) {
              this.state = S_DOCTYPE_QUOTE;
              this.q = c;
            }
        }
      }
      sDoctypeQuote() {
        const q = this.q;
        if (this.captureToChar(q)) {
          this.text += String.fromCodePoint(q);
          this.q = null;
          this.state = S_DOCTYPE;
        }
      }
      sDTD() {
        const c = this.captureTo(DTD_TERMINATOR);
        if (c === EOC) {
          return;
        }
        this.text += String.fromCodePoint(c);
        if (c === CLOSE_BRACKET) {
          this.state = S_DOCTYPE;
        } else if (c === LESS) {
          this.state = S_DTD_OPEN_WAKA;
        } else if (isQuote(c)) {
          this.state = S_DTD_QUOTED;
          this.q = c;
        }
      }
      sDTDQuoted() {
        const q = this.q;
        if (this.captureToChar(q)) {
          this.text += String.fromCodePoint(q);
          this.state = S_DTD;
          this.q = null;
        }
      }
      sDTDOpenWaka() {
        const c = this.getCodeNorm();
        this.text += String.fromCodePoint(c);
        switch (c) {
          case BANG:
            this.state = S_DTD_OPEN_WAKA_BANG;
            this.openWakaBang = "";
            break;
          case QUESTION:
            this.state = S_DTD_PI;
            break;
          default:
            this.state = S_DTD;
        }
      }
      sDTDOpenWakaBang() {
        const char = String.fromCodePoint(this.getCodeNorm());
        const owb = this.openWakaBang += char;
        this.text += char;
        if (owb !== "-") {
          this.state = owb === "--" ? S_DTD_COMMENT : S_DTD;
          this.openWakaBang = "";
        }
      }
      sDTDComment() {
        if (this.captureToChar(MINUS)) {
          this.text += "-";
          this.state = S_DTD_COMMENT_ENDING;
        }
      }
      sDTDCommentEnding() {
        const c = this.getCodeNorm();
        this.text += String.fromCodePoint(c);
        this.state = c === MINUS ? S_DTD_COMMENT_ENDED : S_DTD_COMMENT;
      }
      sDTDCommentEnded() {
        const c = this.getCodeNorm();
        this.text += String.fromCodePoint(c);
        if (c === GREATER) {
          this.state = S_DTD;
        } else {
          this.fail("malformed comment.");
          this.state = S_DTD_COMMENT;
        }
      }
      sDTDPI() {
        if (this.captureToChar(QUESTION)) {
          this.text += "?";
          this.state = S_DTD_PI_ENDING;
        }
      }
      sDTDPIEnding() {
        const c = this.getCodeNorm();
        this.text += String.fromCodePoint(c);
        if (c === GREATER) {
          this.state = S_DTD;
        }
      }
      sText() {
        if (this.tags.length !== 0) {
          this.handleTextInRoot();
        } else {
          this.handleTextOutsideRoot();
        }
      }
      sEntity() {
        let { i: start } = this;
        const { chunk } = this;
        loop:
          while (true) {
            switch (this.getCode()) {
              case NL_LIKE:
                this.entity += `${chunk.slice(start, this.prevI)}
`;
                start = this.i;
                break;
              case SEMICOLON: {
                const { entityReturnState } = this;
                const entity = this.entity + chunk.slice(start, this.prevI);
                this.state = entityReturnState;
                let parsed;
                if (entity === "") {
                  this.fail("empty entity name.");
                  parsed = "&;";
                } else {
                  parsed = this.parseEntity(entity);
                  this.entity = "";
                }
                if (entityReturnState !== S_TEXT || this.textHandler !== void 0) {
                  this.text += parsed;
                }
                break loop;
              }
              case EOC:
                this.entity += chunk.slice(start);
                break loop;
              default:
            }
          }
      }
      sOpenWaka() {
        const c = this.getCode();
        if (isNameStartChar(c)) {
          this.state = S_OPEN_TAG;
          this.unget();
          this.xmlDeclPossible = false;
        } else {
          switch (c) {
            case FORWARD_SLASH:
              this.state = S_CLOSE_TAG;
              this.xmlDeclPossible = false;
              break;
            case BANG:
              this.state = S_OPEN_WAKA_BANG;
              this.openWakaBang = "";
              this.xmlDeclPossible = false;
              break;
            case QUESTION:
              this.state = S_PI_FIRST_CHAR;
              break;
            default:
              this.fail("disallowed character in tag name");
              this.state = S_TEXT;
              this.xmlDeclPossible = false;
          }
        }
      }
      sOpenWakaBang() {
        this.openWakaBang += String.fromCodePoint(this.getCodeNorm());
        switch (this.openWakaBang) {
          case "[CDATA[":
            if (!this.sawRoot && !this.reportedTextBeforeRoot) {
              this.fail("text data outside of root node.");
              this.reportedTextBeforeRoot = true;
            }
            if (this.closedRoot && !this.reportedTextAfterRoot) {
              this.fail("text data outside of root node.");
              this.reportedTextAfterRoot = true;
            }
            this.state = S_CDATA;
            this.openWakaBang = "";
            break;
          case "--":
            this.state = S_COMMENT;
            this.openWakaBang = "";
            break;
          case "DOCTYPE":
            this.state = S_DOCTYPE;
            if (this.doctype || this.sawRoot) {
              this.fail("inappropriately located doctype declaration.");
            }
            this.openWakaBang = "";
            break;
          default:
            if (this.openWakaBang.length >= 7) {
              this.fail("incorrect syntax.");
            }
        }
      }
      sComment() {
        if (this.captureToChar(MINUS)) {
          this.state = S_COMMENT_ENDING;
        }
      }
      sCommentEnding() {
        var _a;
        const c = this.getCodeNorm();
        if (c === MINUS) {
          this.state = S_COMMENT_ENDED;
          (_a = this.commentHandler) === null || _a === void 0 ? void 0 : _a.call(this, this.text);
          this.text = "";
        } else {
          this.text += `-${String.fromCodePoint(c)}`;
          this.state = S_COMMENT;
        }
      }
      sCommentEnded() {
        const c = this.getCodeNorm();
        if (c !== GREATER) {
          this.fail("malformed comment.");
          this.text += `--${String.fromCodePoint(c)}`;
          this.state = S_COMMENT;
        } else {
          this.state = S_TEXT;
        }
      }
      sCData() {
        if (this.captureToChar(CLOSE_BRACKET)) {
          this.state = S_CDATA_ENDING;
        }
      }
      sCDataEnding() {
        const c = this.getCodeNorm();
        if (c === CLOSE_BRACKET) {
          this.state = S_CDATA_ENDING_2;
        } else {
          this.text += `]${String.fromCodePoint(c)}`;
          this.state = S_CDATA;
        }
      }
      sCDataEnding2() {
        var _a;
        const c = this.getCodeNorm();
        switch (c) {
          case GREATER: {
            (_a = this.cdataHandler) === null || _a === void 0 ? void 0 : _a.call(this, this.text);
            this.text = "";
            this.state = S_TEXT;
            break;
          }
          case CLOSE_BRACKET:
            this.text += "]";
            break;
          default:
            this.text += `]]${String.fromCodePoint(c)}`;
            this.state = S_CDATA;
        }
      }
      // We need this separate state to check the first character fo the pi target
      // with this.nameStartCheck which allows less characters than this.nameCheck.
      sPIFirstChar() {
        const c = this.getCodeNorm();
        if (this.nameStartCheck(c)) {
          this.piTarget += String.fromCodePoint(c);
          this.state = S_PI_REST;
        } else if (c === QUESTION || isS(c)) {
          this.fail("processing instruction without a target.");
          this.state = c === QUESTION ? S_PI_ENDING : S_PI_BODY;
        } else {
          this.fail("disallowed character in processing instruction name.");
          this.piTarget += String.fromCodePoint(c);
          this.state = S_PI_REST;
        }
      }
      sPIRest() {
        const { chunk, i: start } = this;
        while (true) {
          const c = this.getCodeNorm();
          if (c === EOC) {
            this.piTarget += chunk.slice(start);
            return;
          }
          if (!this.nameCheck(c)) {
            this.piTarget += chunk.slice(start, this.prevI);
            const isQuestion = c === QUESTION;
            if (isQuestion || isS(c)) {
              if (this.piTarget === "xml") {
                if (!this.xmlDeclPossible) {
                  this.fail("an XML declaration must be at the start of the document.");
                }
                this.state = isQuestion ? S_XML_DECL_ENDING : S_XML_DECL_NAME_START;
              } else {
                this.state = isQuestion ? S_PI_ENDING : S_PI_BODY;
              }
            } else {
              this.fail("disallowed character in processing instruction name.");
              this.piTarget += String.fromCodePoint(c);
            }
            break;
          }
        }
      }
      sPIBody() {
        if (this.text.length === 0) {
          const c = this.getCodeNorm();
          if (c === QUESTION) {
            this.state = S_PI_ENDING;
          } else if (!isS(c)) {
            this.text = String.fromCodePoint(c);
          }
        } else if (this.captureToChar(QUESTION)) {
          this.state = S_PI_ENDING;
        }
      }
      sPIEnding() {
        var _a;
        const c = this.getCodeNorm();
        if (c === GREATER) {
          const { piTarget } = this;
          if (piTarget.toLowerCase() === "xml") {
            this.fail("the XML declaration must appear at the start of the document.");
          }
          (_a = this.piHandler) === null || _a === void 0 ? void 0 : _a.call(this, {
            target: piTarget,
            body: this.text
          });
          this.piTarget = this.text = "";
          this.state = S_TEXT;
        } else if (c === QUESTION) {
          this.text += "?";
        } else {
          this.text += `?${String.fromCodePoint(c)}`;
          this.state = S_PI_BODY;
        }
        this.xmlDeclPossible = false;
      }
      sXMLDeclNameStart() {
        const c = this.skipSpaces();
        if (c === QUESTION) {
          this.state = S_XML_DECL_ENDING;
          return;
        }
        if (c !== EOC) {
          this.state = S_XML_DECL_NAME;
          this.name = String.fromCodePoint(c);
        }
      }
      sXMLDeclName() {
        const c = this.captureTo(XML_DECL_NAME_TERMINATOR);
        if (c === QUESTION) {
          this.state = S_XML_DECL_ENDING;
          this.name += this.text;
          this.text = "";
          this.fail("XML declaration is incomplete.");
          return;
        }
        if (!(isS(c) || c === EQUAL)) {
          return;
        }
        this.name += this.text;
        this.text = "";
        if (!this.xmlDeclExpects.includes(this.name)) {
          switch (this.name.length) {
            case 0:
              this.fail("did not expect any more name/value pairs.");
              break;
            case 1:
              this.fail(`expected the name ${this.xmlDeclExpects[0]}.`);
              break;
            default:
              this.fail(`expected one of ${this.xmlDeclExpects.join(", ")}`);
          }
        }
        this.state = c === EQUAL ? S_XML_DECL_VALUE_START : S_XML_DECL_EQ;
      }
      sXMLDeclEq() {
        const c = this.getCodeNorm();
        if (c === QUESTION) {
          this.state = S_XML_DECL_ENDING;
          this.fail("XML declaration is incomplete.");
          return;
        }
        if (isS(c)) {
          return;
        }
        if (c !== EQUAL) {
          this.fail("value required.");
        }
        this.state = S_XML_DECL_VALUE_START;
      }
      sXMLDeclValueStart() {
        const c = this.getCodeNorm();
        if (c === QUESTION) {
          this.state = S_XML_DECL_ENDING;
          this.fail("XML declaration is incomplete.");
          return;
        }
        if (isS(c)) {
          return;
        }
        if (!isQuote(c)) {
          this.fail("value must be quoted.");
          this.q = SPACE;
        } else {
          this.q = c;
        }
        this.state = S_XML_DECL_VALUE;
      }
      sXMLDeclValue() {
        const c = this.captureTo([this.q, QUESTION]);
        if (c === QUESTION) {
          this.state = S_XML_DECL_ENDING;
          this.text = "";
          this.fail("XML declaration is incomplete.");
          return;
        }
        if (c === EOC) {
          return;
        }
        const value = this.text;
        this.text = "";
        switch (this.name) {
          case "version": {
            this.xmlDeclExpects = ["encoding", "standalone"];
            const version = value;
            this.xmlDecl.version = version;
            if (!/^1\.[0-9]+$/.test(version)) {
              this.fail("version number must match /^1\\.[0-9]+$/.");
            } else if (!this.opt.forceXMLVersion) {
              this.setXMLVersion(version);
            }
            break;
          }
          case "encoding":
            if (!/^[A-Za-z][A-Za-z0-9._-]*$/.test(value)) {
              this.fail("encoding value must match /^[A-Za-z0-9][A-Za-z0-9._-]*$/.");
            }
            this.xmlDeclExpects = ["standalone"];
            this.xmlDecl.encoding = value;
            break;
          case "standalone":
            if (value !== "yes" && value !== "no") {
              this.fail('standalone value must match "yes" or "no".');
            }
            this.xmlDeclExpects = [];
            this.xmlDecl.standalone = value;
            break;
          default:
        }
        this.name = "";
        this.state = S_XML_DECL_SEPARATOR;
      }
      sXMLDeclSeparator() {
        const c = this.getCodeNorm();
        if (c === QUESTION) {
          this.state = S_XML_DECL_ENDING;
          return;
        }
        if (!isS(c)) {
          this.fail("whitespace required.");
          this.unget();
        }
        this.state = S_XML_DECL_NAME_START;
      }
      sXMLDeclEnding() {
        var _a;
        const c = this.getCodeNorm();
        if (c === GREATER) {
          if (this.piTarget !== "xml") {
            this.fail("processing instructions are not allowed before root.");
          } else if (this.name !== "version" && this.xmlDeclExpects.includes("version")) {
            this.fail("XML declaration must contain a version.");
          }
          (_a = this.xmldeclHandler) === null || _a === void 0 ? void 0 : _a.call(this, this.xmlDecl);
          this.name = "";
          this.piTarget = this.text = "";
          this.state = S_TEXT;
        } else {
          this.fail("The character ? is disallowed anywhere in XML declarations.");
        }
        this.xmlDeclPossible = false;
      }
      sOpenTag() {
        var _a;
        const c = this.captureNameChars();
        if (c === EOC) {
          return;
        }
        const tag = this.tag = {
          name: this.name,
          attributes: /* @__PURE__ */ Object.create(null)
        };
        this.name = "";
        if (this.xmlnsOpt) {
          this.topNS = tag.ns = /* @__PURE__ */ Object.create(null);
        }
        (_a = this.openTagStartHandler) === null || _a === void 0 ? void 0 : _a.call(this, tag);
        this.sawRoot = true;
        if (!this.fragmentOpt && this.closedRoot) {
          this.fail("documents may contain only one root.");
        }
        switch (c) {
          case GREATER:
            this.openTag();
            break;
          case FORWARD_SLASH:
            this.state = S_OPEN_TAG_SLASH;
            break;
          default:
            if (!isS(c)) {
              this.fail("disallowed character in tag name.");
            }
            this.state = S_ATTRIB;
        }
      }
      sOpenTagSlash() {
        if (this.getCode() === GREATER) {
          this.openSelfClosingTag();
        } else {
          this.fail("forward-slash in opening tag not followed by >.");
          this.state = S_ATTRIB;
        }
      }
      sAttrib() {
        const c = this.skipSpaces();
        if (c === EOC) {
          return;
        }
        if (isNameStartChar(c)) {
          this.unget();
          this.state = S_ATTRIB_NAME;
        } else if (c === GREATER) {
          this.openTag();
        } else if (c === FORWARD_SLASH) {
          this.state = S_OPEN_TAG_SLASH;
        } else {
          this.fail("disallowed character in attribute name.");
        }
      }
      sAttribName() {
        const c = this.captureNameChars();
        if (c === EQUAL) {
          this.state = S_ATTRIB_VALUE;
        } else if (isS(c)) {
          this.state = S_ATTRIB_NAME_SAW_WHITE;
        } else if (c === GREATER) {
          this.fail("attribute without value.");
          this.pushAttrib(this.name, this.name);
          this.name = this.text = "";
          this.openTag();
        } else if (c !== EOC) {
          this.fail("disallowed character in attribute name.");
        }
      }
      sAttribNameSawWhite() {
        const c = this.skipSpaces();
        switch (c) {
          case EOC:
            return;
          case EQUAL:
            this.state = S_ATTRIB_VALUE;
            break;
          default:
            this.fail("attribute without value.");
            this.text = "";
            this.name = "";
            if (c === GREATER) {
              this.openTag();
            } else if (isNameStartChar(c)) {
              this.unget();
              this.state = S_ATTRIB_NAME;
            } else {
              this.fail("disallowed character in attribute name.");
              this.state = S_ATTRIB;
            }
        }
      }
      sAttribValue() {
        const c = this.getCodeNorm();
        if (isQuote(c)) {
          this.q = c;
          this.state = S_ATTRIB_VALUE_QUOTED;
        } else if (!isS(c)) {
          this.fail("unquoted attribute value.");
          this.state = S_ATTRIB_VALUE_UNQUOTED;
          this.unget();
        }
      }
      sAttribValueQuoted() {
        const { q, chunk } = this;
        let { i: start } = this;
        while (true) {
          switch (this.getCode()) {
            case q:
              this.pushAttrib(this.name, this.text + chunk.slice(start, this.prevI));
              this.name = this.text = "";
              this.q = null;
              this.state = S_ATTRIB_VALUE_CLOSED;
              return;
            case AMP:
              this.text += chunk.slice(start, this.prevI);
              this.state = S_ENTITY;
              this.entityReturnState = S_ATTRIB_VALUE_QUOTED;
              return;
            case NL:
            case NL_LIKE:
            case TAB:
              this.text += `${chunk.slice(start, this.prevI)} `;
              start = this.i;
              break;
            case LESS:
              this.text += chunk.slice(start, this.prevI);
              this.fail("disallowed character.");
              return;
            case EOC:
              this.text += chunk.slice(start);
              return;
            default:
          }
        }
      }
      sAttribValueClosed() {
        const c = this.getCodeNorm();
        if (isS(c)) {
          this.state = S_ATTRIB;
        } else if (c === GREATER) {
          this.openTag();
        } else if (c === FORWARD_SLASH) {
          this.state = S_OPEN_TAG_SLASH;
        } else if (isNameStartChar(c)) {
          this.fail("no whitespace between attributes.");
          this.unget();
          this.state = S_ATTRIB_NAME;
        } else {
          this.fail("disallowed character in attribute name.");
        }
      }
      sAttribValueUnquoted() {
        const c = this.captureTo(ATTRIB_VALUE_UNQUOTED_TERMINATOR);
        switch (c) {
          case AMP:
            this.state = S_ENTITY;
            this.entityReturnState = S_ATTRIB_VALUE_UNQUOTED;
            break;
          case LESS:
            this.fail("disallowed character.");
            break;
          case EOC:
            break;
          default:
            if (this.text.includes("]]>")) {
              this.fail('the string "]]>" is disallowed in char data.');
            }
            this.pushAttrib(this.name, this.text);
            this.name = this.text = "";
            if (c === GREATER) {
              this.openTag();
            } else {
              this.state = S_ATTRIB;
            }
        }
      }
      sCloseTag() {
        const c = this.captureNameChars();
        if (c === GREATER) {
          this.closeTag();
        } else if (isS(c)) {
          this.state = S_CLOSE_TAG_SAW_WHITE;
        } else if (c !== EOC) {
          this.fail("disallowed character in closing tag.");
        }
      }
      sCloseTagSawWhite() {
        switch (this.skipSpaces()) {
          case GREATER:
            this.closeTag();
            break;
          case EOC:
            break;
          default:
            this.fail("disallowed character in closing tag.");
        }
      }
      // END OF STATE ENGINE METHODS
      handleTextInRoot() {
        let { i: start, forbiddenState } = this;
        const { chunk, textHandler: handler } = this;
        scanLoop:
          while (true) {
            switch (this.getCode()) {
              case LESS: {
                this.state = S_OPEN_WAKA;
                if (handler !== void 0) {
                  const { text } = this;
                  const slice = chunk.slice(start, this.prevI);
                  if (text.length !== 0) {
                    handler(text + slice);
                    this.text = "";
                  } else if (slice.length !== 0) {
                    handler(slice);
                  }
                }
                forbiddenState = FORBIDDEN_START;
                break scanLoop;
              }
              case AMP:
                this.state = S_ENTITY;
                this.entityReturnState = S_TEXT;
                if (handler !== void 0) {
                  this.text += chunk.slice(start, this.prevI);
                }
                forbiddenState = FORBIDDEN_START;
                break scanLoop;
              case CLOSE_BRACKET:
                switch (forbiddenState) {
                  case FORBIDDEN_START:
                    forbiddenState = FORBIDDEN_BRACKET;
                    break;
                  case FORBIDDEN_BRACKET:
                    forbiddenState = FORBIDDEN_BRACKET_BRACKET;
                    break;
                  case FORBIDDEN_BRACKET_BRACKET:
                    break;
                  default:
                    throw new Error("impossible state");
                }
                break;
              case GREATER:
                if (forbiddenState === FORBIDDEN_BRACKET_BRACKET) {
                  this.fail('the string "]]>" is disallowed in char data.');
                }
                forbiddenState = FORBIDDEN_START;
                break;
              case NL_LIKE:
                if (handler !== void 0) {
                  this.text += `${chunk.slice(start, this.prevI)}
`;
                }
                start = this.i;
                forbiddenState = FORBIDDEN_START;
                break;
              case EOC:
                if (handler !== void 0) {
                  this.text += chunk.slice(start);
                }
                break scanLoop;
              default:
                forbiddenState = FORBIDDEN_START;
            }
          }
        this.forbiddenState = forbiddenState;
      }
      handleTextOutsideRoot() {
        let { i: start } = this;
        const { chunk, textHandler: handler } = this;
        let nonSpace = false;
        outRootLoop:
          while (true) {
            const code = this.getCode();
            switch (code) {
              case LESS: {
                this.state = S_OPEN_WAKA;
                if (handler !== void 0) {
                  const { text } = this;
                  const slice = chunk.slice(start, this.prevI);
                  if (text.length !== 0) {
                    handler(text + slice);
                    this.text = "";
                  } else if (slice.length !== 0) {
                    handler(slice);
                  }
                }
                break outRootLoop;
              }
              case AMP:
                this.state = S_ENTITY;
                this.entityReturnState = S_TEXT;
                if (handler !== void 0) {
                  this.text += chunk.slice(start, this.prevI);
                }
                nonSpace = true;
                break outRootLoop;
              case NL_LIKE:
                if (handler !== void 0) {
                  this.text += `${chunk.slice(start, this.prevI)}
`;
                }
                start = this.i;
                break;
              case EOC:
                if (handler !== void 0) {
                  this.text += chunk.slice(start);
                }
                break outRootLoop;
              default:
                if (!isS(code)) {
                  nonSpace = true;
                }
            }
          }
        if (!nonSpace) {
          return;
        }
        if (!this.sawRoot && !this.reportedTextBeforeRoot) {
          this.fail("text data outside of root node.");
          this.reportedTextBeforeRoot = true;
        }
        if (this.closedRoot && !this.reportedTextAfterRoot) {
          this.fail("text data outside of root node.");
          this.reportedTextAfterRoot = true;
        }
      }
      pushAttribNS(name, value) {
        var _a;
        const { prefix, local } = this.qname(name);
        const attr = { name, prefix, local, value };
        this.attribList.push(attr);
        (_a = this.attributeHandler) === null || _a === void 0 ? void 0 : _a.call(this, attr);
        if (prefix === "xmlns") {
          const trimmed = value.trim();
          if (this.currentXMLVersion === "1.0" && trimmed === "") {
            this.fail("invalid attempt to undefine prefix in XML 1.0");
          }
          this.topNS[local] = trimmed;
          nsPairCheck(this, local, trimmed);
        } else if (name === "xmlns") {
          const trimmed = value.trim();
          this.topNS[""] = trimmed;
          nsPairCheck(this, "", trimmed);
        }
      }
      pushAttribPlain(name, value) {
        var _a;
        const attr = { name, value };
        this.attribList.push(attr);
        (_a = this.attributeHandler) === null || _a === void 0 ? void 0 : _a.call(this, attr);
      }
      /**
       * End parsing. This performs final well-formedness checks and resets the
       * parser to a clean state.
       *
       * @returns this
       */
      end() {
        var _a, _b;
        if (!this.sawRoot) {
          this.fail("document must contain a root element.");
        }
        const { tags } = this;
        while (tags.length > 0) {
          const tag = tags.pop();
          this.fail(`unclosed tag: ${tag.name}`);
        }
        if (this.state !== S_BEGIN && this.state !== S_TEXT) {
          this.fail("unexpected end.");
        }
        const { text } = this;
        if (text.length !== 0) {
          (_a = this.textHandler) === null || _a === void 0 ? void 0 : _a.call(this, text);
          this.text = "";
        }
        this._closed = true;
        (_b = this.endHandler) === null || _b === void 0 ? void 0 : _b.call(this);
        this._init();
        return this;
      }
      /**
       * Resolve a namespace prefix.
       *
       * @param prefix The prefix to resolve.
       *
       * @returns The namespace URI or ``undefined`` if the prefix is not defined.
       */
      resolve(prefix) {
        var _a, _b;
        let uri = this.topNS[prefix];
        if (uri !== void 0) {
          return uri;
        }
        const { tags } = this;
        for (let index = tags.length - 1; index >= 0; index--) {
          uri = tags[index].ns[prefix];
          if (uri !== void 0) {
            return uri;
          }
        }
        uri = this.ns[prefix];
        if (uri !== void 0) {
          return uri;
        }
        return (_b = (_a = this.opt).resolvePrefix) === null || _b === void 0 ? void 0 : _b.call(_a, prefix);
      }
      /**
       * Parse a qname into its prefix and local name parts.
       *
       * @param name The name to parse
       *
       * @returns
       */
      qname(name) {
        const colon = name.indexOf(":");
        if (colon === -1) {
          return { prefix: "", local: name };
        }
        const local = name.slice(colon + 1);
        const prefix = name.slice(0, colon);
        if (prefix === "" || local === "" || local.includes(":")) {
          this.fail(`malformed name: ${name}.`);
        }
        return { prefix, local };
      }
      processAttribsNS() {
        var _a;
        const { attribList } = this;
        const tag = this.tag;
        {
          const { prefix, local } = this.qname(tag.name);
          tag.prefix = prefix;
          tag.local = local;
          const uri = tag.uri = (_a = this.resolve(prefix)) !== null && _a !== void 0 ? _a : "";
          if (prefix !== "") {
            if (prefix === "xmlns") {
              this.fail('tags may not have "xmlns" as prefix.');
            }
            if (uri === "") {
              this.fail(`unbound namespace prefix: ${JSON.stringify(prefix)}.`);
              tag.uri = prefix;
            }
          }
        }
        if (attribList.length === 0) {
          return;
        }
        const { attributes } = tag;
        const seen = /* @__PURE__ */ new Set();
        for (const attr of attribList) {
          const { name, prefix, local } = attr;
          let uri;
          let eqname;
          if (prefix === "") {
            uri = name === "xmlns" ? XMLNS_NAMESPACE : "";
            eqname = name;
          } else {
            uri = this.resolve(prefix);
            if (uri === void 0) {
              this.fail(`unbound namespace prefix: ${JSON.stringify(prefix)}.`);
              uri = prefix;
            }
            eqname = `{${uri}}${local}`;
          }
          if (seen.has(eqname)) {
            this.fail(`duplicate attribute: ${eqname}.`);
          }
          seen.add(eqname);
          attr.uri = uri;
          attributes[name] = attr;
        }
        this.attribList = [];
      }
      processAttribsPlain() {
        const { attribList } = this;
        const attributes = this.tag.attributes;
        for (const { name, value } of attribList) {
          if (attributes[name] !== void 0) {
            this.fail(`duplicate attribute: ${name}.`);
          }
          attributes[name] = value;
        }
        this.attribList = [];
      }
      /**
       * Handle a complete open tag. This parser code calls this once it has seen
       * the whole tag. This method checks for well-formeness and then emits
       * ``onopentag``.
       */
      openTag() {
        var _a;
        this.processAttribs();
        const { tags } = this;
        const tag = this.tag;
        tag.isSelfClosing = false;
        (_a = this.openTagHandler) === null || _a === void 0 ? void 0 : _a.call(this, tag);
        tags.push(tag);
        this.state = S_TEXT;
        this.name = "";
      }
      /**
       * Handle a complete self-closing tag. This parser code calls this once it has
       * seen the whole tag. This method checks for well-formeness and then emits
       * ``onopentag`` and ``onclosetag``.
       */
      openSelfClosingTag() {
        var _a, _b, _c;
        this.processAttribs();
        const { tags } = this;
        const tag = this.tag;
        tag.isSelfClosing = true;
        (_a = this.openTagHandler) === null || _a === void 0 ? void 0 : _a.call(this, tag);
        (_b = this.closeTagHandler) === null || _b === void 0 ? void 0 : _b.call(this, tag);
        const top = this.tag = (_c = tags[tags.length - 1]) !== null && _c !== void 0 ? _c : null;
        if (top === null) {
          this.closedRoot = true;
        }
        this.state = S_TEXT;
        this.name = "";
      }
      /**
       * Handle a complete close tag. This parser code calls this once it has seen
       * the whole tag. This method checks for well-formeness and then emits
       * ``onclosetag``.
       */
      closeTag() {
        const { tags, name } = this;
        this.state = S_TEXT;
        this.name = "";
        if (name === "") {
          this.fail("weird empty close tag.");
          this.text += "</>";
          return;
        }
        const handler = this.closeTagHandler;
        let l = tags.length;
        while (l-- > 0) {
          const tag = this.tag = tags.pop();
          this.topNS = tag.ns;
          handler === null || handler === void 0 ? void 0 : handler(tag);
          if (tag.name === name) {
            break;
          }
          this.fail("unexpected close tag.");
        }
        if (l === 0) {
          this.closedRoot = true;
        } else if (l < 0) {
          this.fail(`unmatched closing tag: ${name}.`);
          this.text += `</${name}>`;
        }
      }
      /**
       * Resolves an entity. Makes any necessary well-formedness checks.
       *
       * @param entity The entity to resolve.
       *
       * @returns The parsed entity.
       */
      parseEntity(entity) {
        if (entity[0] !== "#") {
          const defined = this.ENTITIES[entity];
          if (defined !== void 0) {
            return defined;
          }
          this.fail(this.isName(entity) ? "undefined entity." : "disallowed character in entity name.");
          return `&${entity};`;
        }
        let num = NaN;
        if (entity[1] === "x" && /^#x[0-9a-f]+$/i.test(entity)) {
          num = parseInt(entity.slice(2), 16);
        } else if (/^#[0-9]+$/.test(entity)) {
          num = parseInt(entity.slice(1), 10);
        }
        if (!this.isChar(num)) {
          this.fail("malformed character entity.");
          return `&${entity};`;
        }
        return String.fromCodePoint(num);
      }
    };
    exports.SaxesParser = SaxesParser3;
  }
});

// src/worker/main.mjs
import path17 from "node:path";
import { randomUUID as randomUUID4 } from "node:crypto";
import { readFile as readFile7, realpath as realpath3, stat as stat5 } from "node:fs/promises";
import { fileURLToPath as fileURLToPath2, pathToFileURL as pathToFileURL2 } from "node:url";

// src/worker/workspace.mjs
import { access, readdir as readdir2, realpath, readFile as readFile2, stat as stat2 } from "node:fs/promises";
import path3 from "node:path";

// node_modules/@noble/hashes/esm/utils.js
function isBytes(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array";
}
function abytes(b, ...lengths) {
  if (!isBytes(b))
    throw new Error("Uint8Array expected");
  if (lengths.length > 0 && !lengths.includes(b.length))
    throw new Error("Uint8Array expected of length " + lengths + ", got length=" + b.length);
}
function aexists(instance, checkFinished = true) {
  if (instance.destroyed)
    throw new Error("Hash instance has been destroyed");
  if (checkFinished && instance.finished)
    throw new Error("Hash#digest() has already been called");
}
function aoutput(out, instance) {
  abytes(out);
  const min = instance.outputLen;
  if (out.length < min) {
    throw new Error("digestInto() expects output buffer of length at least " + min);
  }
}
function clean(...arrays) {
  for (let i = 0; i < arrays.length; i++) {
    arrays[i].fill(0);
  }
}
function createView(arr) {
  return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
}
function rotr(word, shift) {
  return word << 32 - shift | word >>> shift;
}
var hasHexBuiltin = /* @__PURE__ */ (() => (
  // @ts-ignore
  typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function"
))();
var hexes = /* @__PURE__ */ Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
function bytesToHex(bytes) {
  abytes(bytes);
  if (hasHexBuiltin)
    return bytes.toHex();
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += hexes[bytes[i]];
  }
  return hex;
}
function utf8ToBytes(str) {
  if (typeof str !== "string")
    throw new Error("string expected");
  return new Uint8Array(new TextEncoder().encode(str));
}
function toBytes(data) {
  if (typeof data === "string")
    data = utf8ToBytes(data);
  abytes(data);
  return data;
}
var Hash = class {
};
function createHasher(hashCons) {
  const hashC = (msg) => hashCons().update(toBytes(msg)).digest();
  const tmp = hashCons();
  hashC.outputLen = tmp.outputLen;
  hashC.blockLen = tmp.blockLen;
  hashC.create = () => hashCons();
  return hashC;
}

// node_modules/@noble/hashes/esm/_md.js
function setBigUint64(view, byteOffset, value, isLE) {
  if (typeof view.setBigUint64 === "function")
    return view.setBigUint64(byteOffset, value, isLE);
  const _32n = BigInt(32);
  const _u32_max = BigInt(4294967295);
  const wh = Number(value >> _32n & _u32_max);
  const wl = Number(value & _u32_max);
  const h = isLE ? 4 : 0;
  const l = isLE ? 0 : 4;
  view.setUint32(byteOffset + h, wh, isLE);
  view.setUint32(byteOffset + l, wl, isLE);
}
function Chi(a, b, c) {
  return a & b ^ ~a & c;
}
function Maj(a, b, c) {
  return a & b ^ a & c ^ b & c;
}
var HashMD = class extends Hash {
  constructor(blockLen, outputLen, padOffset, isLE) {
    super();
    this.finished = false;
    this.length = 0;
    this.pos = 0;
    this.destroyed = false;
    this.blockLen = blockLen;
    this.outputLen = outputLen;
    this.padOffset = padOffset;
    this.isLE = isLE;
    this.buffer = new Uint8Array(blockLen);
    this.view = createView(this.buffer);
  }
  update(data) {
    aexists(this);
    data = toBytes(data);
    abytes(data);
    const { view, buffer, blockLen } = this;
    const len = data.length;
    for (let pos = 0; pos < len; ) {
      const take = Math.min(blockLen - this.pos, len - pos);
      if (take === blockLen) {
        const dataView = createView(data);
        for (; blockLen <= len - pos; pos += blockLen)
          this.process(dataView, pos);
        continue;
      }
      buffer.set(data.subarray(pos, pos + take), this.pos);
      this.pos += take;
      pos += take;
      if (this.pos === blockLen) {
        this.process(view, 0);
        this.pos = 0;
      }
    }
    this.length += data.length;
    this.roundClean();
    return this;
  }
  digestInto(out) {
    aexists(this);
    aoutput(out, this);
    this.finished = true;
    const { buffer, view, blockLen, isLE } = this;
    let { pos } = this;
    buffer[pos++] = 128;
    clean(this.buffer.subarray(pos));
    if (this.padOffset > blockLen - pos) {
      this.process(view, 0);
      pos = 0;
    }
    for (let i = pos; i < blockLen; i++)
      buffer[i] = 0;
    setBigUint64(view, blockLen - 8, BigInt(this.length * 8), isLE);
    this.process(view, 0);
    const oview = createView(out);
    const len = this.outputLen;
    if (len % 4)
      throw new Error("_sha2: outputLen should be aligned to 32bit");
    const outLen = len / 4;
    const state = this.get();
    if (outLen > state.length)
      throw new Error("_sha2: outputLen bigger than state");
    for (let i = 0; i < outLen; i++)
      oview.setUint32(4 * i, state[i], isLE);
  }
  digest() {
    const { buffer, outputLen } = this;
    this.digestInto(buffer);
    const res = buffer.slice(0, outputLen);
    this.destroy();
    return res;
  }
  _cloneInto(to) {
    to || (to = new this.constructor());
    to.set(...this.get());
    const { blockLen, buffer, length, finished, destroyed, pos } = this;
    to.destroyed = destroyed;
    to.finished = finished;
    to.length = length;
    to.pos = pos;
    if (length % blockLen)
      to.buffer.set(buffer);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
};
var SHA256_IV = /* @__PURE__ */ Uint32Array.from([
  1779033703,
  3144134277,
  1013904242,
  2773480762,
  1359893119,
  2600822924,
  528734635,
  1541459225
]);

// node_modules/@noble/hashes/esm/sha2.js
var SHA256_K = /* @__PURE__ */ Uint32Array.from([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);
var SHA256_W = /* @__PURE__ */ new Uint32Array(64);
var SHA256 = class extends HashMD {
  constructor(outputLen = 32) {
    super(64, outputLen, 8, false);
    this.A = SHA256_IV[0] | 0;
    this.B = SHA256_IV[1] | 0;
    this.C = SHA256_IV[2] | 0;
    this.D = SHA256_IV[3] | 0;
    this.E = SHA256_IV[4] | 0;
    this.F = SHA256_IV[5] | 0;
    this.G = SHA256_IV[6] | 0;
    this.H = SHA256_IV[7] | 0;
  }
  get() {
    const { A, B, C, D, E, F, G, H } = this;
    return [A, B, C, D, E, F, G, H];
  }
  // prettier-ignore
  set(A, B, C, D, E, F, G, H) {
    this.A = A | 0;
    this.B = B | 0;
    this.C = C | 0;
    this.D = D | 0;
    this.E = E | 0;
    this.F = F | 0;
    this.G = G | 0;
    this.H = H | 0;
  }
  process(view, offset) {
    for (let i = 0; i < 16; i++, offset += 4)
      SHA256_W[i] = view.getUint32(offset, false);
    for (let i = 16; i < 64; i++) {
      const W15 = SHA256_W[i - 15];
      const W2 = SHA256_W[i - 2];
      const s0 = rotr(W15, 7) ^ rotr(W15, 18) ^ W15 >>> 3;
      const s1 = rotr(W2, 17) ^ rotr(W2, 19) ^ W2 >>> 10;
      SHA256_W[i] = s1 + SHA256_W[i - 7] + s0 + SHA256_W[i - 16] | 0;
    }
    let { A, B, C, D, E, F, G, H } = this;
    for (let i = 0; i < 64; i++) {
      const sigma1 = rotr(E, 6) ^ rotr(E, 11) ^ rotr(E, 25);
      const T1 = H + sigma1 + Chi(E, F, G) + SHA256_K[i] + SHA256_W[i] | 0;
      const sigma0 = rotr(A, 2) ^ rotr(A, 13) ^ rotr(A, 22);
      const T2 = sigma0 + Maj(A, B, C) | 0;
      H = G;
      G = F;
      F = E;
      E = D + T1 | 0;
      D = C;
      C = B;
      B = A;
      A = T1 + T2 | 0;
    }
    A = A + this.A | 0;
    B = B + this.B | 0;
    C = C + this.C | 0;
    D = D + this.D | 0;
    E = E + this.E | 0;
    F = F + this.F | 0;
    G = G + this.G | 0;
    H = H + this.H | 0;
    this.set(A, B, C, D, E, F, G, H);
  }
  roundClean() {
    clean(SHA256_W);
  }
  destroy() {
    this.set(0, 0, 0, 0, 0, 0, 0, 0);
    clean(this.buffer);
  }
};
var sha256 = /* @__PURE__ */ createHasher(() => new SHA256());

// src/file-hint.mjs
function fileHint(text) {
  const normalized = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const bytes = new TextEncoder().encode(normalized);
  let lines = 1;
  for (let i = 0; i < normalized.length; i++) if (normalized.charCodeAt(i) === 10) lines++;
  return { hash: bytesToHex(sha256(bytes)), bytes: bytes.length, lines };
}

// src/worker/dotnet.mjs
import path from "node:path";
import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { existsSync, readFileSync, readdirSync, realpathSync } from "node:fs";

// src/worker/toolchain.mjs
var oldestSdkMajor = 10;
function selectToolchain(table, sdkVersion2) {
  const sdkMajor = Number(/^(\d+)\./.exec(sdkVersion2 || "")?.[1]);
  if (!Number.isSafeInteger(sdkMajor)) throw Error("Unrecognized .NET SDK version: " + sdkVersion2);
  const known = Object.keys(table).map(Number).filter(Number.isSafeInteger).sort((a, b) => a - b);
  if (!known.length) throw Error("The C# toolchain table is empty.");
  if (sdkMajor < known[0]) throw Error("C# for Orca needs the .NET " + known[0] + " SDK or later. Found " + sdkVersion2 + ".");
  const knownMajor = known.filter((major) => major <= sdkMajor).at(-1);
  return {
    sdkMajor,
    sdkVersion: sdkVersion2,
    knownMajor,
    bestEffort: sdkMajor > knownMajor,
    framework: "net" + sdkMajor + ".0",
    csharpLs: table[knownMajor],
    csharpLsFramework: "net" + knownMajor + ".0"
  };
}

// src/worker/dotnet.mjs
var run = promisify(execFile);
var executable = process.platform === "win32" ? "dotnet.exe" : "dotnet";
var configuredPath = "";
var choices = /* @__PURE__ */ new Map();
function versionKey(name) {
  return (name.match(/\d+/g) || []).map(Number);
}
function newestFirst(a, b) {
  const left = versionKey(a), right = versionKey(b);
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const difference = (right[i] ?? -1) - (left[i] ?? -1);
    if (difference) return difference;
  }
  return 0;
}
function homebrewInstalls(prefix, list) {
  const opt = path.join(prefix, "opt");
  let names = [];
  try {
    names = list(opt);
  } catch {
    return [];
  }
  const versioned = names.filter((name) => /^dotnet@\d/.test(name)).sort(newestFirst);
  return [names.includes("dotnet") ? "dotnet" : null, ...versioned].filter(Boolean).map((name) => path.join(opt, name, "libexec", executable));
}
function registeredInstalls(read, arch) {
  const files = ["/etc/dotnet/install_location_" + arch, "/etc/dotnet/install_location"];
  return files.flatMap((file) => {
    try {
      const folder = read(file).split(/\r?\n/)[0].trim();
      return folder ? [path.join(folder, executable)] : [];
    } catch {
      return [];
    }
  });
}
function dotnetCandidates({
  setting = configuredPath,
  env = process.env,
  platform = process.platform,
  arch = process.arch,
  home = os.homedir(),
  exists = existsSync,
  read = (file) => readFileSync(file, "utf8"),
  list = readdirSync,
  real = realpathSync
} = {}) {
  if (setting) return [setting];
  const name = platform === "win32" ? "dotnet.exe" : "dotnet";
  const delimiter = platform === "win32" ? ";" : ":";
  const candidates2 = [
    ...(env.PATH || "").split(delimiter).filter(Boolean).map((dir) => path.join(dir, name)),
    env.DOTNET_ROOT && path.join(env.DOTNET_ROOT, name)
  ];
  if (platform === "win32") {
    candidates2.push(env.ProgramFiles && path.join(env.ProgramFiles, "dotnet", name));
  } else {
    candidates2.push(
      ...registeredInstalls(read, arch),
      "/usr/local/share/dotnet/" + name,
      path.join(home, ".dotnet", name),
      ...homebrewInstalls("/opt/homebrew", list),
      ...homebrewInstalls("/usr/local", list),
      "/usr/share/dotnet/" + name,
      "/usr/lib/dotnet/" + name
    );
  }
  const seen = /* @__PURE__ */ new Set();
  return candidates2.filter((file) => {
    if (!file || !path.isAbsolute(file) || !exists(file)) return false;
    let key = file;
    try {
      key = real(file);
    } catch {
      return false;
    }
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
function dotnetEnvironment(exe, base = process.env) {
  let folder = path.dirname(exe);
  try {
    folder = path.dirname(realpathSync(exe));
  } catch {
  }
  const env = { ...base, DOTNET_ROOT: folder, PATH: folder + path.delimiter + (base.PATH || "") };
  for (const key of Object.keys(env)) if (/^DOTNET_ROOT_/i.test(key)) delete env[key];
  return env;
}
function describe(exe, sdkVersion2) {
  return {
    exe,
    sdkVersion: sdkVersion2,
    sdkMajor: Number(sdkVersion2.split(".")[0]),
    env: (extra = {}) => dotnetEnvironment(exe, { ...process.env, ...extra })
  };
}
async function sdkVersion(exe, cwd) {
  const { stdout } = await run(exe, ["--version"], {
    cwd,
    windowsHide: true,
    env: dotnetEnvironment(exe, { ...process.env, DOTNET_CLI_UI_LANGUAGE: "en-US", DOTNET_NOLOGO: "1" })
  });
  const version = stdout.trim().split(/\r?\n/).pop();
  if (!/^\d+\.\d+\.\d+/.test(version)) throw Error(exe + " reported an unexpected SDK version: " + version);
  return version;
}
async function choose(root) {
  const candidates2 = dotnetCandidates();
  if (!candidates2.length) {
    throw Error(configuredPath ? "The .NET CLI path in C# settings does not exist: " + configuredPath : "Install the .NET 10 SDK or later. No dotnet executable was found on PATH or in the standard install folders.");
  }
  let first, unsupported;
  for (const exe of candidates2) {
    try {
      const dotnet = describe(exe, await sdkVersion(exe, root));
      if (dotnet.sdkMajor >= oldestSdkMajor) return dotnet;
      unsupported ??= dotnet;
    } catch (error) {
      first ??= (error.stderr || error.stdout || error.message).trim();
    }
  }
  if (unsupported) return unsupported;
  throw Error(first.slice(0, 4e3) + "\n\nChecked: " + candidates2.join(", "));
}
function sdkScope(dir) {
  for (let current = path.resolve(dir); ; current = path.dirname(current)) {
    if (existsSync(path.join(current, "global.json"))) return current;
    if (path.dirname(current) === current) return null;
  }
}
function dotnetFor(dir) {
  const scope = sdkScope(dir);
  const key = scope ?? "";
  if (!choices.has(key)) {
    choices.set(key, choose(scope ?? path.resolve(dir)).then((dotnet) => ({ ...dotnet, globalJson: scope && path.join(scope, "global.json") })).catch((error) => {
      choices.delete(key);
      throw error;
    }));
  }
  return choices.get(key);
}
async function runDotnet(dir, args, options = {}) {
  const dotnet = await dotnetFor(dir);
  return run(dotnet.exe, args, { windowsHide: true, cwd: dir, ...options, env: dotnet.env(options.env) });
}
function forgetDotnet() {
  choices.clear();
}
function configureDotnet(setting) {
  const next = typeof setting === "string" ? setting.trim() : "";
  if (next === configuredPath) return false;
  configuredPath = next;
  choices.clear();
  return true;
}

// src/worker/helpers.mjs
import { createHash } from "node:crypto";
import { existsSync as existsSync2 } from "node:fs";
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, stat, utimes, writeFile } from "node:fs/promises";
import os2 from "node:os";
import path2 from "node:path";
var helperSources = /\.(?:fs|fsproj|cs|csproj)$|^toolchains\.json$/i;
var unusedAfter = 30 * 24 * 60 * 60 * 1e3;
var abandonedBuildAfter = 60 * 60 * 1e3;
function summarizeBuildOutput(text) {
  const errors = [...new Set(text.split(/\r?\n/).filter((line) => /(?:^|\s|:)error [A-Z]+\d+\s*:|: error /.test(line)).map((line) => line.trim()))];
  return errors.length ? errors.slice(0, 20).join("\n") : text.trim().slice(-4e3);
}
async function sourceHash(source) {
  const files = [];
  async function visit2(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!["bin", "obj"].includes(entry.name)) await visit2(path2.join(dir, entry.name));
      } else if (entry.isFile() && helperSources.test(entry.name)) files.push(path2.join(dir, entry.name));
    }
  }
  await visit2(source);
  const hash = createHash("sha256");
  for (const file of files.sort()) {
    hash.update(path2.relative(source, file).replaceAll("\\", "/") + "\0");
    hash.update(await readFile(file));
    hash.update("\0");
  }
  return hash.digest("hex");
}
async function buildHelpers(source, output, artifacts, dotnet) {
  const table = JSON.parse(await readFile(path2.join(source, "toolchains.json"), "utf8"));
  const toolchain = { ...selectToolchain(table, dotnet.sdkVersion), sourceHash: await sourceHash(source) };
  const properties = ["-p:HelperFramework=" + toolchain.framework];
  await mkdir(artifacts, { recursive: true });
  await writeFile(path2.join(artifacts, "global.json"), JSON.stringify({ sdk: { version: dotnet.sdkVersion, rollForward: "disable" } }));
  const publish = (project, dest, extra = []) => run(dotnet.exe, [
    "publish",
    path2.join(source, project),
    "-c",
    "Release",
    "--artifacts-path",
    artifacts,
    "-p:DebugType=None",
    "-o",
    dest,
    ...properties,
    ...extra
  ], { cwd: artifacts, windowsHide: true, maxBuffer: 64 * 1024 * 1024, env: dotnet.env({ DOTNET_CLI_UI_LANGUAGE: "en-US", DOTNET_NOLOGO: "1" }) });
  try {
    await publish(
      "Orca.Roslyn.fsproj",
      path2.join(artifacts, "roslyn-host"),
      ["-p:CSharpLsVersion=" + toolchain.csharpLs, "-p:CSharpLsFramework=" + toolchain.csharpLsFramework]
    );
    await mkdir(output, { recursive: true });
    await cp(path2.join(artifacts, "roslyn-host/Orca.Roslyn.dll"), path2.join(output, "Orca.Roslyn.dll"));
    await publish("SolutionTree/SolutionTree.csproj", path2.join(output, "tree"));
    await publish("HotReload/HotReload.csproj", path2.join(output, "hotreload"));
  } catch (error) {
    const log = (error.stdout || "") + "\n" + (error.stderr || "");
    throw new Error("C# helper setup failed with .NET SDK " + toolchain.sdkVersion + " (" + dotnet.exe + "). Install the .NET 10 SDK or later and check NuGet access.\n" + summarizeBuildOutput(log.trim() ? log : error.message), { cause: error });
  }
  await cp(path2.join(source, "SolutionTree/LICENSE.txt"), path2.join(output, "tree/SolutionPersistence-LICENSE.txt"));
  await writeFile(path2.join(output, "toolchain.json"), JSON.stringify(toolchain, null, 2) + "\n");
  await writeFile(path2.join(output, "dotnet-tools.json"), JSON.stringify({
    version: 1,
    isRoot: true,
    tools: { "csharp-ls": { version: toolchain.csharpLs, commands: ["csharp-ls"] } }
  }, null, 2) + "\n");
  return toolchain;
}
async function readToolchain(helpers) {
  return JSON.parse(await readFile(path2.join(helpers, "toolchain.json"), "utf8"));
}
function cacheRoot() {
  const base = process.platform === "win32" ? process.env.LOCALAPPDATA || os2.homedir() : process.env.XDG_CACHE_HOME || path2.join(os2.homedir(), process.platform === "darwin" ? "Library/Caches" : ".cache");
  return path2.join(base, "orca-csharp", "helpers");
}
async function markUsed(dir) {
  const now = /* @__PURE__ */ new Date();
  const marker = path2.join(dir, "last-used");
  try {
    await utimes(marker, now, now);
  } catch {
    await writeFile(marker, "");
  }
}
async function pruneHelpers(parent, keep, now = Date.now()) {
  for (const entry of await readdir(parent, { withFileTypes: true }).catch(() => [])) {
    if (!entry.isDirectory() || entry.name === keep) continue;
    const dir = path2.join(parent, entry.name);
    const building = entry.name.startsWith(".build-");
    const info = await stat(building ? dir : path2.join(dir, "last-used")).catch(() => stat(dir)).catch(() => null);
    if (info && now - info.mtimeMs > (building ? abandonedBuildAfter : unusedAfter))
      await rm(dir, { recursive: true, force: true }).catch(() => {
      });
  }
}
var prebuiltDirectory = (source) => path2.join(source, "prebuilt");
async function prebuilt(source, dotnet) {
  const dir = prebuiltDirectory(source);
  if (!existsSync2(path2.join(dir, "Orca.Roslyn.dll"))) return null;
  const toolchain = await readToolchain(dir);
  return toolchain.sdkMajor === dotnet.sdkMajor ? { dir, toolchain } : null;
}
async function prepare(source, dotnet, parent) {
  const shipped = await prebuilt(source, dotnet);
  if (shipped) return shipped;
  const table = JSON.parse(await readFile(path2.join(source, "toolchains.json"), "utf8"));
  const toolchain = selectToolchain(table, dotnet.sdkVersion);
  const name = (await sourceHash(source)).slice(0, 12) + "-net" + toolchain.sdkMajor;
  const dest = path2.join(parent, name);
  if (existsSync2(path2.join(dest, "Orca.Roslyn.dll"))) {
    await markUsed(dest);
    return { dir: dest, toolchain: await readToolchain(dest) };
  }
  await mkdir(parent, { recursive: true });
  const stage = await mkdtemp(path2.join(parent, ".build-"));
  try {
    const output = path2.join(stage, "server");
    await buildHelpers(source, output, path2.join(stage, "artifacts"), dotnet);
    await writeFile(path2.join(output, "last-used"), "");
    try {
      await rename(output, dest);
    } catch (error) {
      if (!existsSync2(path2.join(dest, "Orca.Roslyn.dll"))) throw error;
    }
    await pruneHelpers(parent, name);
    return { dir: dest, toolchain: await readToolchain(dest) };
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}
var pending = /* @__PURE__ */ new Map();
var expected = /* @__PURE__ */ new Map();
function expectedToolchain(source, dotnet) {
  const key = JSON.stringify([source, dotnet.exe, dotnet.sdkMajor]);
  if (!expected.has(key)) {
    expected.set(key, (async () => {
      const table = JSON.parse(await readFile(path2.join(source, "toolchains.json"), "utf8"));
      return selectToolchain(table, dotnet.sdkVersion);
    })().catch((error) => {
      expected.delete(key);
      throw error;
    }));
  }
  return expected.get(key);
}
function forgetHelpers() {
  pending.clear();
  expected.clear();
}
function helperDirectory(source, dotnet, parent = cacheRoot()) {
  const key = JSON.stringify([source, dotnet.exe, dotnet.sdkMajor, parent]);
  if (!pending.has(key)) {
    pending.set(key, prepare(source, dotnet, parent).catch((error) => {
      pending.delete(key);
      throw error;
    }));
  }
  return pending.get(key);
}

// src/worker/workspace.mjs
function targetFolder(root, target) {
  return path3.dirname(path3.resolve(root, target));
}
var ignored = /* @__PURE__ */ new Set([".git", ".vs", ".idea", ".orca", "bin", "obj", "node_modules", "packages"]);
function inside(root, file) {
  const rel = path3.relative(root, file);
  return rel !== ".." && !rel.startsWith(".." + path3.sep) && !path3.isAbsolute(rel);
}
async function resolveFile(root, relative, extension) {
  if (typeof relative !== "string" || path3.isAbsolute(relative) || !extension.test(relative))
    throw Error("Choose a workspace file.");
  const file = await realpath(path3.resolve(root, relative));
  if (!inside(root, file) || !(await stat2(file)).isFile()) throw Error("Choose a file inside this workspace.");
  return file;
}
async function indexWorkspace(root, includeSources = true) {
  const paths = [], files = [], projects = [], solutions = [];
  async function visit2(dir) {
    for (const entry of await readdir2(dir, { withFileTypes: true })) {
      const file = path3.join(dir, entry.name);
      if (entry.isDirectory() && !ignored.has(entry.name)) await visit2(file);
      else if (entry.isFile()) {
        const rel = path3.relative(root, file);
        if (includeSources) paths.push(rel);
        if (includeSources && /\.csx?$/i.test(file)) files.push(rel);
        else if (/\.csproj$/i.test(file)) projects.push(rel);
        else if (/\.slnx?$/i.test(file)) solutions.push(rel);
      }
    }
  }
  await visit2(root);
  return { paths: paths.sort(), files: files.sort(), projects: projects.sort(), solutions: solutions.sort() };
}
async function candidates(root, index, input, suggested = []) {
  const query = String(input.query || "").toLowerCase();
  const paths = [.../* @__PURE__ */ new Set([...suggested, ...index.files])].filter((rel) => rel.toLowerCase().includes(query));
  if (!input.hash) return paths.slice(0, 100).map((path18) => ({ path: path18, matches: false }));
  async function check(rel) {
    index.sizes ??= /* @__PURE__ */ new Map();
    if (!index.sizes.has(rel))
      index.sizes.set(rel, stat2(path3.join(root, rel)).then((info) => info.size, () => null));
    const size = await index.sizes.get(rel);
    if (size >= input.bytes && size <= input.bytes + input.lines + 3) {
      const file = await resolveFile(root, rel, /\.csx?$/i).catch(() => null);
      if (file) {
        const text = await readFile2(file, "utf8").catch(() => void 0);
        if (text !== void 0) return { path: rel, matches: fileHint(text).hash === input.hash };
      }
    }
    return { path: rel, matches: false };
  }
  const matching = [], others = [];
  for (let offset = 0; offset < paths.length && matching.length < 100; offset += 32) {
    const batch = await Promise.all(paths.slice(offset, offset + 32).map(check));
    for (const row of batch) {
      const group = row.matches ? matching : others;
      if (group.length < 100) group.push(row);
    }
  }
  return [...matching, ...others].slice(0, 100);
}
async function solutionLayouts(root, index, solutions, serverDir) {
  if (!solutions.length) return [];
  const dotnet = await dotnetFor(root);
  const { dir: helpers, toolchain } = await helperDirectory(serverDir, dotnet);
  const reader = run(dotnet.exe, ["exec", ...rollForward(toolchain), path3.join(helpers, "tree/SolutionTree.dll")], {
    cwd: root,
    maxBuffer: 64 * 1024 * 1024,
    windowsHide: true,
    env: dotnet.env()
  });
  reader.child.stdin.on("error", () => {
  });
  reader.child.stdin.end(JSON.stringify(solutions));
  const { stdout } = await reader;
  const files = new Set(index.paths), projects = new Set(index.projects);
  return JSON.parse(stdout).map((layout) => {
    if (layout.error) return layout;
    return {
      solution: layout.solution,
      projects: layout.projects.filter((project) => projects.has(project.path)),
      folders: layout.folders.map((folder) => ({ path: folder.path, items: folder.items.filter((file) => files.has(file)) }))
    };
  });
}
async function evaluateFrameworks(root, project, items, properties) {
  const file = await resolveFile(root, project, /\.csproj$/i);
  async function evaluate(framework) {
    const args = ["msbuild", file, "-nologo", "-getItem:" + items, "-getProperty:TargetFrameworks," + properties];
    if (framework) args.push("-property:TargetFramework=" + framework);
    const { stdout } = await runDotnet(path3.dirname(file), args, { maxBuffer: 64 * 1024 * 1024 });
    return JSON.parse(stdout);
  }
  const initial = await evaluate();
  const frameworks = initial.Properties.TargetFrameworks.split(";").filter(Boolean);
  const evaluations = [];
  for (const framework of frameworks) evaluations.push(await evaluate(framework));
  return evaluations.length ? evaluations : [initial];
}
async function projectDependencies(root, project) {
  const evaluations = await evaluateFrameworks(
    root,
    project,
    "ProjectReference,PackageReference,FrameworkReference",
    "TargetFramework,ProjectAssetsFile"
  );
  const groups = { Projects: /* @__PURE__ */ new Set(), Packages: /* @__PURE__ */ new Set(), Frameworks: /* @__PURE__ */ new Set() };
  const missing = /* @__PURE__ */ new Set(), assetsFiles = /* @__PURE__ */ new Map();
  for (const { Properties, Items } of evaluations) {
    const framework = Properties.TargetFramework;
    const assetsFile = Properties.ProjectAssetsFile;
    if (!assetsFiles.has(assetsFile)) {
      const file = assetsFile && await resolveFile(root, path3.relative(root, assetsFile), /\.json$/i).catch(() => null);
      const assets2 = file && await readFile2(file, "utf8").then(JSON.parse).catch(() => null);
      assetsFiles.set(assetsFile, assets2);
    }
    const assets = assetsFiles.get(assetsFile);
    const targetKey = Object.keys(assets?.project?.frameworks || {}).find((key) => key === framework || assets.project.frameworks[key].targetAlias === framework);
    const target = assets?.targets?.[targetKey];
    const versions = /* @__PURE__ */ new Map();
    for (const [id, info] of Object.entries(target || {})) {
      if (info.type === "package") {
        const [name, version] = id.split("/");
        versions.set(name.toLowerCase(), version);
      }
    }
    const suffix = evaluations.length > 1 ? " (" + framework + ")" : "";
    for (const item of Items.ProjectReference) groups.Projects.add(item.Identity + suffix);
    for (const item of Items.FrameworkReference) groups.Frameworks.add(item.Identity + suffix);
    if (!target) missing.add(framework || "project");
    for (const item of Items.PackageReference) {
      const version = versions.get(item.Identity.toLowerCase());
      groups.Packages.add(item.Identity + (version ? " \xB7 " + version : "") + suffix);
    }
  }
  return {
    groups: Object.fromEntries(Object.entries(groups).map(([name, values]) => [name, [...values].sort()])),
    missing: [...missing]
  };
}
async function compileItems(root, project) {
  const file = path3.resolve(root, project);
  const evaluations = await evaluateFrameworks(root, project, "Compile", "TargetFramework");
  const items = /* @__PURE__ */ new Map();
  async function collect(evaluation) {
    for (const item of evaluation.Items.Compile) {
      const rel = path3.relative(root, item.FullPath);
      if (!inside(root, item.FullPath) || !/\.cs$/i.test(rel)) continue;
      const safe = await resolveFile(root, rel, /\.cs$/i).catch(() => null);
      if (!safe) continue;
      const logical = (item.Link || path3.relative(path3.dirname(file), item.FullPath)).replaceAll("\\", "/");
      const display = logical.split("/").includes("..") ? path3.basename(item.FullPath) : logical;
      const row = { path: path3.relative(root, safe), display };
      items.set(JSON.stringify(row), row);
    }
  }
  for (const evaluation of evaluations) await collect(evaluation);
  return [...items.values()].sort((a, b) => a.display.localeCompare(b.display));
}
function rollForward(toolchain) {
  return toolchain.bestEffort ? ["--roll-forward", "Major"] : [];
}
async function roslynHost(dir, toolDir2, signal) {
  const dotnet = await dotnetFor(dir);
  const { dir: helpers, toolchain } = await helperDirectory(toolDir2, dotnet);
  const { stdout } = await run(
    dotnet.exe,
    ["nuget", "locals", "global-packages", "--list", "--force-english-output"],
    { cwd: helpers, signal, env: dotnet.env() }
  );
  const cache = stdout.match(/^global-packages:\s*(.+)$/m)?.[1].trim();
  if (!cache) throw Error("Could not locate the .NET global packages folder.");
  const runtime = path3.join(
    cache,
    "csharp-ls",
    toolchain.csharpLs,
    "tools",
    toolchain.csharpLsFramework,
    "any",
    "CSharpLanguageServer"
  );
  await access(runtime + ".deps.json").catch(() => {
    throw Error("Run dotnet tool restore to install csharp-ls.");
  });
  return {
    dotnet,
    helpers,
    toolchain,
    args: [
      "exec",
      ...rollForward(toolchain),
      "--depsfile",
      runtime + ".deps.json",
      "--runtimeconfig",
      runtime + ".runtimeconfig.json",
      path3.join(helpers, "Orca.Roslyn.dll")
    ]
  };
}
async function findProjectTarget(root, index, relative, { toolDir: toolDir2, project, target, signal }) {
  const proximity = (project2) => {
    const dir = path3.dirname(project2);
    return inside(dir, relative) ? dir.length : -1;
  };
  const projects = project ? [project] : [...index.projects].sort((a, b) => proximity(b) - proximity(a));
  return projectQuery(
    root,
    toolDir2,
    "--project-targets",
    { file: relative, projects, solutions: index.solutions, preferred: target },
    signal
  );
}
function restoreInputs(root, target, toolDir2) {
  return projectQuery(targetFolder(root, target), toolDir2, "--restore-inputs", path3.resolve(root, target));
}
async function projectQuery(dir, toolDir2, command, input, signal) {
  const host = await roslynHost(dir, toolDir2, signal);
  const lookup = run(host.dotnet.exe, [...host.args, command], { cwd: dir, signal, windowsHide: true, env: host.dotnet.env() });
  lookup.child.stdin.on("error", () => {
  });
  lookup.child.stdin.end(JSON.stringify(input));
  const { stdout } = await lookup;
  return JSON.parse(stdout);
}

// src/worker/search.mjs
import path4 from "node:path";
import { lstatSync, watch } from "node:fs";
function watchSdkSelection(root, onChange) {
  const watchers = [];
  for (let dir = path4.dirname(root); ; dir = path4.dirname(dir)) {
    try {
      const watcher = watch(dir, { persistent: false }, (_, name) => {
        if (name === "global.json") onChange();
      });
      watcher.on("error", () => watcher.close());
      watchers.push(watcher);
    } catch {
    }
    if (path4.dirname(dir) === dir) break;
  }
  return () => {
    for (const watcher of watchers) watcher.close();
  };
}
function workspaceIndex(root, onRestore, onSdkChange) {
  let index, knownSources, restoreTimer, activeRestores = 0;
  const stopSdkWatch = onSdkChange ? watchSdkSelection(root, onSdkChange) : () => {
  };
  const sizes = /* @__PURE__ */ new Map();
  const assets = /* @__PURE__ */ new Set(), targets = /* @__PURE__ */ new Set();
  function scheduleRestore() {
    clearTimeout(restoreTimer);
    if (activeRestores || !(assets.size || targets.size)) return;
    restoreTimer = setTimeout(() => {
      const changes = { assets: [...assets], targets: [...targets] };
      assets.clear();
      targets.clear();
      onRestore?.(changes);
    }, 500);
  }
  const state = {
    generation: 0,
    membership: 0,
    beginRestore() {
      activeRestores++;
      clearTimeout(restoreTimer);
    },
    endRestore(target) {
      activeRestores--;
      if (target) targets.add(target);
      scheduleRestore();
    },
    owners: /* @__PURE__ */ new Map(),
    invalidate(membership = false) {
      if (membership) {
        state.membership++;
        state.owners.clear();
        knownSources = null;
      }
      state.generation++;
      sizes.clear();
      index = null;
    },
    read(fresh = false) {
      if (!index || fresh) {
        if (fresh) sizes.clear();
        const pending2 = indexWorkspace(root).then((inventory) => {
          if (index === pending2) {
            if (knownSources && (inventory.files.length !== knownSources.size || inventory.files.some((file) => !knownSources.has(file)))) {
              state.membership++;
              state.generation++;
              state.owners.clear();
            }
            knownSources = new Set(inventory.files);
          }
          return { ...inventory, sizes };
        }).catch((error) => {
          if (index === pending2) index = null;
          throw error;
        });
        index = pending2;
      }
      return index;
    },
    close() {
      clearTimeout(restoreTimer);
      watcher?.close();
      stopSdkWatch();
    }
  };
  let watcher;
  try {
    watcher = watch(root, { recursive: true, persistent: false }, (event, name) => {
      if (name && path4.basename(name) === "project.assets.json") {
        assets.add(path4.resolve(root, name));
        scheduleRestore();
        return;
      }
      if (name && /\.nuget\.g\.(props|targets)$/i.test(name)) return;
      if (name && path4.basename(name) === "global.json") onSdkChange?.();
      if (name && /(?:^|[/\\])(?:\.git|\.orca|bin|obj|node_modules|packages)(?:[/\\]|$)/.test(name)) return;
      const source = name && /\.csx?$/i.test(name);
      if (source && knownSources?.has(path4.normalize(name))) {
        let stillPresent = event === "change";
        if (!stillPresent) {
          try {
            stillPresent = lstatSync(path4.join(root, name), { throwIfNoEntry: false })?.isFile();
          } catch {
          }
        }
        if (stillPresent) {
          sizes.delete(path4.normalize(name));
          state.generation++;
          return;
        }
      }
      const projectChange = !name || /\.(?:csproj|slnx?|props|targets|projitems)$/i.test(name);
      if (projectChange || event === "rename" || source)
        state.invalidate(
          projectChange || source || event === "rename" && !path4.extname(name)
        );
    });
    watcher.on("error", () => {
      watcher.close();
      watcher = null;
      state.invalidate(true);
    });
  } catch {
  }
  state.refreshIfUnwatched = () => {
    if (!watcher) state.invalidate(true);
  };
  return state;
}
function fileRow(file) {
  return { path: file, name: path4.basename(file), detail: path4.dirname(file) };
}
function fileScore({ name, stem, full }, query) {
  if (name === query || stem === query) return 0;
  if (name.startsWith(query)) return 1;
  if (name.includes(query)) return 2;
  if (full.includes(query)) return 3;
  let i = 0;
  for (const char of name) {
    if (query[i] === char && ++i === query.length) return 4;
  }
  return -1;
}
function searchFiles(index, input) {
  const query = input.trim().toLowerCase().replaceAll("\\", "/");
  if (!query) return index.paths.slice(0, 100).sort((a, b) => a.length - b.length).map(fileRow);
  index.searchKeys ??= index.paths.map((file) => {
    const full = file.toLowerCase().replaceAll("\\", "/");
    const name = path4.posix.basename(full);
    return { file, full, name, stem: name.replace(/\.[^.]+$/, "") };
  });
  const previous = index.lastFileSearch;
  const candidates2 = previous && query.startsWith(previous.query) ? previous.matches : index.searchKeys;
  const matches = [], ranked = [];
  for (const entry of candidates2) {
    const score = fileScore(entry, query);
    if (score < 0) continue;
    matches.push(entry);
    ranked.push({ file: entry.file, score });
  }
  index.lastFileSearch = { query, matches };
  return ranked.sort((a, b) => a.score - b.score || a.file.length - b.file.length).slice(0, 100).map(({ file }) => fileRow(file));
}

// src/worker/authoring.mjs
import path5 from "node:path";
import { mkdir as mkdir2, mkdtemp as mkdtemp2, readdir as readdir3, realpath as realpath2, rename as rename2, rm as rm2, rmdir, writeFile as writeFile2 } from "node:fs/promises";
var fileTypes = /* @__PURE__ */ new Map([["Class", "class"], ["Interface", "interface"], ["Record", "record"]]);
var keywords = new Set("abstract as base bool break byte case catch char checked class const continue decimal default delegate do double else enum event explicit extern false finally fixed float for foreach goto if implicit in int interface internal is lock long namespace new null object operator out override params private protected public readonly ref return sbyte sealed short sizeof stackalloc static string struct switch this throw true try typeof uint ulong unchecked unsafe ushort using virtual void volatile while".split(" "));
var environment = { DOTNET_CLI_UI_LANGUAGE: "en-US", DOTNET_NOLOGO: "1" };
async function projectTemplates(directory) {
  const { stdout } = await runDotnet(
    directory,
    ["new", "list", "--type", "project", "--language", "C#", "--columns", "type"],
    { env: environment }
  );
  return stdout.split(/\r?\n/).flatMap((line) => {
    const match = line.trimEnd().match(/^(.+?)\s{2,}(\S+)\s+project$/);
    return match ? [{ label: match[1], value: match[2].split(",")[0] }] : [];
  });
}
function projectAuthoring({ register, workspace, explorers, indexFor, openFile }) {
  const busy = /* @__PURE__ */ new Set();
  async function context({ workspaceId, solution, project, folder }) {
    const ws = await workspace();
    const snapshot = explorers.get(ws.id);
    if (ws.id !== workspaceId || !snapshot) throw Error("Refresh Solution Explorer.");
    if (project) {
      if (!snapshot.projects.includes(project)) throw Error("Select a workspace project.");
      const file2 = await resolveFile(ws.root, project, /\.csproj$/i);
      const directory = await realpath2(path5.resolve(path5.dirname(file2), folder || "."));
      if (!inside(path5.dirname(file2), directory)) throw Error("Select a folder inside the project.");
      return { ws, directory };
    }
    const layout = snapshot.layouts.get(solution);
    if (!layout?.projects || folder && !layout.folders.some((entry) => entry.path === folder))
      throw Error("Select a solution or solution folder.");
    const file = await resolveFile(ws.root, solution, /\.slnx?$/i);
    return { ws, file, layout, directory: path5.dirname(file) };
  }
  register("authoringOptions", async (input) => {
    const { ws, layout, directory } = await context(input);
    if (input.project) return { fileTypes: [...fileTypes.keys()] };
    const index = await indexFor(ws).read();
    return {
      templates: await projectTemplates(directory),
      existing: index.projects.filter((project) => !layout.projects.some((entry) => entry.path === project))
    };
  });
  register("addItem", async (input) => {
    const { ws, file, directory, layout } = await context(input);
    const { name, template, existing, project, folder } = input;
    if (busy.has(ws.root)) throw Error("Another project change is in progress.");
    busy.add(ws.root);
    try {
      if (project) {
        const keyword = fileTypes.get(template);
        if (!keyword || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) throw Error("Enter a C# identifier for the new file.");
        const relative = path5.relative(ws.root, path5.join(directory, name + ".cs"));
        await writeFile2(path5.join(ws.root, relative), "public " + keyword + " " + (keywords.has(name) ? "@" : "") + name + "\n{\n}\n", { flag: "wx" });
        indexFor(ws).invalidate(true);
        const items = await compileItems(ws.root, project);
        if (!items.some((item) => item.path === relative)) throw Error("Created " + relative + ". Its project excludes it from compilation.");
        await openFile(ws, relative, null, { project, target: input.solution || project });
        return { path: relative, project, target: input.solution || project };
      }
      let addition;
      if (existing) {
        addition = await resolveFile(ws.root, existing, /\.csproj$/i);
        if (layout.projects.some((entry) => entry.path === existing)) throw Error("The project already belongs to this solution.");
      } else {
        if (!/^[\w][\w.-]*$/.test(name) || !(await projectTemplates(directory)).some((t) => t.value === template))
          throw Error("Choose an installed project template and enter a project name.");
        const staging = await mkdtemp2(path5.join(directory, ".orca-new-"));
        try {
          const { stdout } = await runDotnet(directory, ["new", template, "--help"], { env: environment });
          const options = stdout.includes("--no-restore") ? ["--no-restore"] : [];
          await runDotnet(
            directory,
            ["new", template, "--language", "C#", "--name", name, "--output", staging, "--no-update-check", ...options],
            { env: environment }
          );
          const projects = (await readdir3(staging)).filter((f) => /\.csproj$/i.test(f));
          if (projects.length !== 1) throw Error("Choose a template that creates one C# project.");
          const destination = path5.join(directory, name);
          await mkdir2(destination);
          try {
            await rename2(staging, destination);
          } catch (error) {
            await rmdir(destination).catch(() => {
            });
            throw error;
          }
          addition = path5.join(destination, projects[0]);
        } finally {
          await rm2(staging, { recursive: true, force: true });
        }
      }
      await runDotnet(directory, [
        "sln",
        file,
        "add",
        addition,
        "--include-references",
        "false",
        ...folder ? ["--solution-folder", folder.replace(/^\/+|\/+$/g, "")] : ["--in-root"]
      ], { env: environment });
      indexFor(ws).invalidate(true);
      return { project: path5.relative(ws.root, addition) };
    } finally {
      busy.delete(ws.root);
    }
  });
}

// src/worker/packages.mjs
import path6 from "node:path";
var packageId = /^[a-z0-9_][a-z0-9_.-]*$/i;
function packageManagement({ register, workspace, explorers, indexFor }) {
  const updating = /* @__PURE__ */ new Set();
  async function projectContext({ workspaceId, project }) {
    const ws = await workspace();
    if (ws.id !== workspaceId || !explorers.get(ws.id)?.projects.includes(project))
      throw Error("Select a project in the active workspace.");
    const file = await resolveFile(ws.root, project, /\.csproj$/i);
    return { ws, file, cwd: path6.dirname(file) };
  }
  register("packageSearch", async (input, _id, signal) => {
    const { ws, cwd } = await projectContext(input);
    const query = input.query?.trim();
    if (!query || query.startsWith("-")) throw Error("Enter a package name.");
    const args = ["package", "search", query, "--format", "json", ...input.exact ? ["--exact-match"] : ["--take", "40"]];
    const { stdout } = await runDotnet(cwd, args, { signal, maxBuffer: 8 * 1024 * 1024 });
    const data = JSON.parse(stdout);
    const results = /* @__PURE__ */ new Map();
    for (const source of data.searchResult || []) for (const pkg of source.packages || []) {
      const row = { id: pkg.id, version: pkg.version || pkg.latestVersion };
      results.set(JSON.stringify([row.id.toLowerCase(), input.exact ? row.version : ""]), row);
    }
    const warnings = (data.problems || []).map((p) => typeof p === "string" ? p : p.text || p.message || JSON.stringify(p));
    return { rows: [...results.values()], warnings };
  });
  register("installedPackages", async (input) => {
    const { ws } = await projectContext(input);
    const { groups } = await projectDependencies(ws.root, input.project);
    return [...new Set(groups.Packages.map((row) => row.split(" ")[0]))];
  });
  register("changePackage", async (input) => {
    const { ws, file, cwd } = await projectContext(input);
    const { action, id, version } = input;
    if (!packageId.test(id || "") || !["add", "remove"].includes(action) || action === "add" && !/^[0-9][a-z0-9.+-]*$/i.test(version || "")) throw Error("Choose a package and version.");
    if (updating.has(ws.root)) throw Error("A package operation is already running.");
    updating.add(ws.root);
    const cache = indexFor(ws);
    cache.beginRestore();
    let completed = false;
    try {
      const args = ["package", action, id, "--project", file, ...action === "add" ? ["--version", version] : []];
      await runDotnet(cwd, args);
      if (action === "remove") await runDotnet(cwd, ["restore", file]);
      completed = true;
      return { message: action === "remove" ? "Removed " + id : "Restored " + id + " " + version };
    } catch (error) {
      throw Error((error.stdout || "") + "\n" + (error.stderr || error.message));
    } finally {
      updating.delete(ws.root);
      cache.endRestore(completed ? input.project : null);
    }
  });
}

// src/worker/debugging.mjs
import path10 from "node:path";

// src/worker/hot-reload.mjs
import path7 from "node:path";
import os3 from "node:os";
import { spawn } from "node:child_process";
import { mkdtemp as mkdtemp3, rm as rm3, writeFile as writeFile3 } from "node:fs/promises";
import { createInterface } from "node:readline";
async function hotReloadSession(toolDir2, project, signal) {
  const directory = await mkdtemp3(path7.join(os3.tmpdir(), "orca-hot-reload-"));
  let compiler, replies, diagnostic = "";
  const dispose = () => {
    compiler?.kill();
    return rm3(directory, { recursive: true, force: true });
  };
  async function reply() {
    const timer = setTimeout(() => compiler.kill(), 3e4);
    try {
      const row = await replies.next();
      if (row.done) throw Error(diagnostic.trim() || "The Hot Reload compiler stopped.");
      return JSON.parse(row.value);
    } finally {
      clearTimeout(timer);
    }
  }
  async function start(program) {
    const dotnet = await dotnetFor(path7.dirname(project));
    const { stdout } = await run(
      dotnet.exe,
      [
        "msbuild",
        project,
        "-nologo",
        "-t:Compile",
        "-p:Configuration=Debug",
        "-p:BuildProjectReferences=false",
        "-p:SkipCompilerExecution=true",
        "-p:ProvideCommandLineArgs=true",
        "-p:NonExistentFile=" + path7.join(directory, "force-compile"),
        "-getItem:CscCommandLineArgs",
        "-getProperty:RoslynTargetsPath,TargetFrameworkIdentifier,TargetFrameworkVersion"
      ],
      { cwd: path7.dirname(project), signal, maxBuffer: 64 * 1024 * 1024, env: dotnet.env() }
    );
    const { Properties: properties, Items: items } = JSON.parse(stdout);
    if (properties.TargetFrameworkIdentifier !== ".NETCoreApp" || properties.TargetFrameworkVersion !== "v10.0")
      throw Error("This adapter supports Hot Reload for .NET 10 startup projects.");
    const args = items.CscCommandLineArgs.map((item) => item.Identity);
    if (!args.length) throw Error("MSBuild did not supply the startup project\u2019s compiler arguments.");
    await writeFile3(path7.join(directory, "compiler.json"), JSON.stringify(args));
    const compilerDir = path7.resolve(path7.dirname(project), properties.RoslynTargetsPath, "bincore");
    const { dir: helpers, toolchain } = await helperDirectory(toolDir2, dotnet);
    compiler = spawn(
      dotnet.exe,
      ["exec", ...rollForward(toolchain), path7.join(helpers, "hotreload/HotReload.dll"), directory, program, compilerDir],
      { cwd: path7.dirname(project), stdio: "pipe", windowsHide: true, signal, env: dotnet.env() }
    );
    compiler.on("error", (error) => {
      diagnostic = error.message;
    });
    compiler.stdin.on("error", (error) => {
      diagnostic = error.message;
    });
    compiler.stderr.setEncoding("utf8").on("data", (chunk) => {
      diagnostic = (diagnostic + chunk).slice(-2e3);
    });
    replies = createInterface({ input: compiler.stdout })[Symbol.asyncIterator]();
    const result = await reply();
    if (result.status !== "ready") throw Error(result.message || "Could not read the initial debug build.");
  }
  async function apply(file, editorText, adapter) {
    compiler.stdin.write(JSON.stringify({ file, editorText }) + "\n");
    const result = await reply();
    if (result.status !== "prepared") return result.message;
    const paths = Object.fromEntries(["metadata", "il", "pdb", "lines"].map((key) => [key, path7.join(directory, result.generation, "delta." + key)]));
    await adapter.request("orca/applyHotReload", paths);
    compiler.stdin.write("commit\n");
    const ack = await reply();
    if (ack.status !== "committed") throw Error(ack.message || "The compiler lost its update baseline.");
    return ack.message;
  }
  return { start, apply, dispose };
}

// src/worker/debug-adapter.mjs
var import_node = __toESM(require_main(), 1);
import path8 from "node:path";
import os4 from "node:os";
import { existsSync as existsSync3 } from "node:fs";
import { spawn as spawn2 } from "node:child_process";
function debugAdapter(onEvent, onExit, env = process.env) {
  const name = process.platform === "win32" ? "netcoredbg.exe" : "netcoredbg";
  const local = path8.join(os4.homedir(), ".local", "share", "orca-csharp", "netcoredbg", name);
  const hotReload = path8.join(path8.dirname(path8.dirname(local)), "netcoredbg-hotreload", name);
  const exe = process.env.ORCA_NETCOREDBG || [hotReload, local].find((file) => existsSync3(file)) || name;
  const child = spawn2(exe, ["--interpreter=vscode"], { stdio: "pipe", windowsHide: true, env });
  const reader = new import_node.StreamMessageReader(child.stdout), writer = new import_node.StreamMessageWriter(child.stdin);
  const pending2 = /* @__PURE__ */ new Map();
  let sequence = 0, ended = false, log = "";
  function end(message) {
    if (ended) return;
    ended = true;
    for (const { reject } of pending2.values()) reject(Error(message));
    pending2.clear();
    onExit(message);
  }
  child.stderr.setEncoding("utf8").on("data", (chunk) => {
    log = (log + chunk).slice(-2e3);
  });
  child.once("error", (error) => end(error.code === "ENOENT" ? "Install NetCoreDbg or set ORCA_NETCOREDBG to its executable." : error.message));
  child.once("close", (code) => end(log.trim() || "Debugger exited" + (code ? " (" + code + ")" : "") + "."));
  reader.onError((error) => end(error.message));
  writer.onError(([error]) => end(error.message));
  reader.listen((msg) => {
    if (msg.type === "event") {
      onEvent(msg.event, msg.body || {});
      return;
    }
    const job = pending2.get(msg.request_seq);
    if (!job) return;
    pending2.delete(msg.request_seq);
    if (msg.success) job.resolve(msg.body || {});
    else job.reject(Error(msg.message || msg.command + " failed."));
  });
  function request(command, args = {}) {
    if (ended) return Promise.reject(Error("The debugger has stopped."));
    const seq = ++sequence;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending2.delete(seq);
        reject(Error(command + " timed out."));
      }, 3e4);
      pending2.set(seq, { resolve: (value) => {
        clearTimeout(timer);
        resolve(value);
      }, reject: (error) => {
        clearTimeout(timer);
        reject(error);
      } });
      writer.write({ seq, type: "request", command, arguments: args }).catch((error) => {
        pending2.get(seq)?.reject(error);
        pending2.delete(seq);
      });
    });
  }
  return { request, async stop() {
    try {
      if (!ended) await request("disconnect", { terminateDebuggee: true });
    } finally {
      child.stdin.end();
      child.kill();
    }
  } };
}

// src/worker/launch.mjs
import path9 from "node:path";
import { readFile as readFile3 } from "node:fs/promises";

// node_modules/jsonc-parser/lib/esm/impl/scanner.js
function createScanner(text, ignoreTrivia = false) {
  const len = text.length;
  let pos = 0, value = "", tokenOffset = 0, token = 16, lineNumber = 0, lineStartOffset = 0, tokenLineStartOffset = 0, prevTokenLineStartOffset = 0, scanError = 0;
  function scanHexDigits(count, exact) {
    let digits = 0;
    let value2 = 0;
    while (digits < count || !exact) {
      let ch = text.charCodeAt(pos);
      if (ch >= 48 && ch <= 57) {
        value2 = value2 * 16 + ch - 48;
      } else if (ch >= 65 && ch <= 70) {
        value2 = value2 * 16 + ch - 65 + 10;
      } else if (ch >= 97 && ch <= 102) {
        value2 = value2 * 16 + ch - 97 + 10;
      } else {
        break;
      }
      pos++;
      digits++;
    }
    if (digits < count) {
      value2 = -1;
    }
    return value2;
  }
  function setPosition(newPosition) {
    pos = newPosition;
    value = "";
    tokenOffset = 0;
    token = 16;
    scanError = 0;
  }
  function scanNumber() {
    let start = pos;
    if (text.charCodeAt(pos) === 48) {
      pos++;
    } else {
      pos++;
      while (pos < text.length && isDigit(text.charCodeAt(pos))) {
        pos++;
      }
    }
    if (pos < text.length && text.charCodeAt(pos) === 46) {
      pos++;
      if (pos < text.length && isDigit(text.charCodeAt(pos))) {
        pos++;
        while (pos < text.length && isDigit(text.charCodeAt(pos))) {
          pos++;
        }
      } else {
        scanError = 3;
        return text.substring(start, pos);
      }
    }
    let end = pos;
    if (pos < text.length && (text.charCodeAt(pos) === 69 || text.charCodeAt(pos) === 101)) {
      pos++;
      if (pos < text.length && text.charCodeAt(pos) === 43 || text.charCodeAt(pos) === 45) {
        pos++;
      }
      if (pos < text.length && isDigit(text.charCodeAt(pos))) {
        pos++;
        while (pos < text.length && isDigit(text.charCodeAt(pos))) {
          pos++;
        }
        end = pos;
      } else {
        scanError = 3;
      }
    }
    return text.substring(start, end);
  }
  function scanString() {
    let result = "", start = pos;
    while (true) {
      if (pos >= len) {
        result += text.substring(start, pos);
        scanError = 2;
        break;
      }
      const ch = text.charCodeAt(pos);
      if (ch === 34) {
        result += text.substring(start, pos);
        pos++;
        break;
      }
      if (ch === 92) {
        result += text.substring(start, pos);
        pos++;
        if (pos >= len) {
          scanError = 2;
          break;
        }
        const ch2 = text.charCodeAt(pos++);
        switch (ch2) {
          case 34:
            result += '"';
            break;
          case 92:
            result += "\\";
            break;
          case 47:
            result += "/";
            break;
          case 98:
            result += "\b";
            break;
          case 102:
            result += "\f";
            break;
          case 110:
            result += "\n";
            break;
          case 114:
            result += "\r";
            break;
          case 116:
            result += "	";
            break;
          case 117:
            const ch3 = scanHexDigits(4, true);
            if (ch3 >= 0) {
              result += String.fromCharCode(ch3);
            } else {
              scanError = 4;
            }
            break;
          default:
            scanError = 5;
        }
        start = pos;
        continue;
      }
      if (ch >= 0 && ch <= 31) {
        if (isLineBreak(ch)) {
          result += text.substring(start, pos);
          scanError = 2;
          break;
        } else {
          scanError = 6;
        }
      }
      pos++;
    }
    return result;
  }
  function scanNext() {
    value = "";
    scanError = 0;
    tokenOffset = pos;
    lineStartOffset = lineNumber;
    prevTokenLineStartOffset = tokenLineStartOffset;
    if (pos >= len) {
      tokenOffset = len;
      return token = 17;
    }
    let code = text.charCodeAt(pos);
    if (isWhiteSpace(code)) {
      do {
        pos++;
        value += String.fromCharCode(code);
        code = text.charCodeAt(pos);
      } while (isWhiteSpace(code));
      return token = 15;
    }
    if (isLineBreak(code)) {
      pos++;
      value += String.fromCharCode(code);
      if (code === 13 && text.charCodeAt(pos) === 10) {
        pos++;
        value += "\n";
      }
      lineNumber++;
      tokenLineStartOffset = pos;
      return token = 14;
    }
    switch (code) {
      // tokens: []{}:,
      case 123:
        pos++;
        return token = 1;
      case 125:
        pos++;
        return token = 2;
      case 91:
        pos++;
        return token = 3;
      case 93:
        pos++;
        return token = 4;
      case 58:
        pos++;
        return token = 6;
      case 44:
        pos++;
        return token = 5;
      // strings
      case 34:
        pos++;
        value = scanString();
        return token = 10;
      // comments
      case 47:
        const start = pos - 1;
        if (text.charCodeAt(pos + 1) === 47) {
          pos += 2;
          while (pos < len) {
            if (isLineBreak(text.charCodeAt(pos))) {
              break;
            }
            pos++;
          }
          value = text.substring(start, pos);
          return token = 12;
        }
        if (text.charCodeAt(pos + 1) === 42) {
          pos += 2;
          const safeLength = len - 1;
          let commentClosed = false;
          while (pos < safeLength) {
            const ch = text.charCodeAt(pos);
            if (ch === 42 && text.charCodeAt(pos + 1) === 47) {
              pos += 2;
              commentClosed = true;
              break;
            }
            pos++;
            if (isLineBreak(ch)) {
              if (ch === 13 && text.charCodeAt(pos) === 10) {
                pos++;
              }
              lineNumber++;
              tokenLineStartOffset = pos;
            }
          }
          if (!commentClosed) {
            pos++;
            scanError = 1;
          }
          value = text.substring(start, pos);
          return token = 13;
        }
        value += String.fromCharCode(code);
        pos++;
        return token = 16;
      // numbers
      case 45:
        value += String.fromCharCode(code);
        pos++;
        if (pos === len || !isDigit(text.charCodeAt(pos))) {
          return token = 16;
        }
      // found a minus, followed by a number so
      // we fall through to proceed with scanning
      // numbers
      case 48:
      case 49:
      case 50:
      case 51:
      case 52:
      case 53:
      case 54:
      case 55:
      case 56:
      case 57:
        value += scanNumber();
        return token = 11;
      // literals and unknown symbols
      default:
        while (pos < len && isUnknownContentCharacter(code)) {
          pos++;
          code = text.charCodeAt(pos);
        }
        if (tokenOffset !== pos) {
          value = text.substring(tokenOffset, pos);
          switch (value) {
            case "true":
              return token = 8;
            case "false":
              return token = 9;
            case "null":
              return token = 7;
          }
          return token = 16;
        }
        value += String.fromCharCode(code);
        pos++;
        return token = 16;
    }
  }
  function isUnknownContentCharacter(code) {
    if (isWhiteSpace(code) || isLineBreak(code)) {
      return false;
    }
    switch (code) {
      case 125:
      case 93:
      case 123:
      case 91:
      case 34:
      case 58:
      case 44:
      case 47:
        return false;
    }
    return true;
  }
  function scanNextNonTrivia() {
    let result;
    do {
      result = scanNext();
    } while (result >= 12 && result <= 15);
    return result;
  }
  return {
    setPosition,
    getPosition: () => pos,
    scan: ignoreTrivia ? scanNextNonTrivia : scanNext,
    getToken: () => token,
    getTokenValue: () => value,
    getTokenOffset: () => tokenOffset,
    getTokenLength: () => pos - tokenOffset,
    getTokenStartLine: () => lineStartOffset,
    getTokenStartCharacter: () => tokenOffset - prevTokenLineStartOffset,
    getTokenError: () => scanError
  };
}
function isWhiteSpace(ch) {
  return ch === 32 || ch === 9;
}
function isLineBreak(ch) {
  return ch === 10 || ch === 13;
}
function isDigit(ch) {
  return ch >= 48 && ch <= 57;
}
var CharacterCodes;
(function(CharacterCodes2) {
  CharacterCodes2[CharacterCodes2["lineFeed"] = 10] = "lineFeed";
  CharacterCodes2[CharacterCodes2["carriageReturn"] = 13] = "carriageReturn";
  CharacterCodes2[CharacterCodes2["space"] = 32] = "space";
  CharacterCodes2[CharacterCodes2["_0"] = 48] = "_0";
  CharacterCodes2[CharacterCodes2["_1"] = 49] = "_1";
  CharacterCodes2[CharacterCodes2["_2"] = 50] = "_2";
  CharacterCodes2[CharacterCodes2["_3"] = 51] = "_3";
  CharacterCodes2[CharacterCodes2["_4"] = 52] = "_4";
  CharacterCodes2[CharacterCodes2["_5"] = 53] = "_5";
  CharacterCodes2[CharacterCodes2["_6"] = 54] = "_6";
  CharacterCodes2[CharacterCodes2["_7"] = 55] = "_7";
  CharacterCodes2[CharacterCodes2["_8"] = 56] = "_8";
  CharacterCodes2[CharacterCodes2["_9"] = 57] = "_9";
  CharacterCodes2[CharacterCodes2["a"] = 97] = "a";
  CharacterCodes2[CharacterCodes2["b"] = 98] = "b";
  CharacterCodes2[CharacterCodes2["c"] = 99] = "c";
  CharacterCodes2[CharacterCodes2["d"] = 100] = "d";
  CharacterCodes2[CharacterCodes2["e"] = 101] = "e";
  CharacterCodes2[CharacterCodes2["f"] = 102] = "f";
  CharacterCodes2[CharacterCodes2["g"] = 103] = "g";
  CharacterCodes2[CharacterCodes2["h"] = 104] = "h";
  CharacterCodes2[CharacterCodes2["i"] = 105] = "i";
  CharacterCodes2[CharacterCodes2["j"] = 106] = "j";
  CharacterCodes2[CharacterCodes2["k"] = 107] = "k";
  CharacterCodes2[CharacterCodes2["l"] = 108] = "l";
  CharacterCodes2[CharacterCodes2["m"] = 109] = "m";
  CharacterCodes2[CharacterCodes2["n"] = 110] = "n";
  CharacterCodes2[CharacterCodes2["o"] = 111] = "o";
  CharacterCodes2[CharacterCodes2["p"] = 112] = "p";
  CharacterCodes2[CharacterCodes2["q"] = 113] = "q";
  CharacterCodes2[CharacterCodes2["r"] = 114] = "r";
  CharacterCodes2[CharacterCodes2["s"] = 115] = "s";
  CharacterCodes2[CharacterCodes2["t"] = 116] = "t";
  CharacterCodes2[CharacterCodes2["u"] = 117] = "u";
  CharacterCodes2[CharacterCodes2["v"] = 118] = "v";
  CharacterCodes2[CharacterCodes2["w"] = 119] = "w";
  CharacterCodes2[CharacterCodes2["x"] = 120] = "x";
  CharacterCodes2[CharacterCodes2["y"] = 121] = "y";
  CharacterCodes2[CharacterCodes2["z"] = 122] = "z";
  CharacterCodes2[CharacterCodes2["A"] = 65] = "A";
  CharacterCodes2[CharacterCodes2["B"] = 66] = "B";
  CharacterCodes2[CharacterCodes2["C"] = 67] = "C";
  CharacterCodes2[CharacterCodes2["D"] = 68] = "D";
  CharacterCodes2[CharacterCodes2["E"] = 69] = "E";
  CharacterCodes2[CharacterCodes2["F"] = 70] = "F";
  CharacterCodes2[CharacterCodes2["G"] = 71] = "G";
  CharacterCodes2[CharacterCodes2["H"] = 72] = "H";
  CharacterCodes2[CharacterCodes2["I"] = 73] = "I";
  CharacterCodes2[CharacterCodes2["J"] = 74] = "J";
  CharacterCodes2[CharacterCodes2["K"] = 75] = "K";
  CharacterCodes2[CharacterCodes2["L"] = 76] = "L";
  CharacterCodes2[CharacterCodes2["M"] = 77] = "M";
  CharacterCodes2[CharacterCodes2["N"] = 78] = "N";
  CharacterCodes2[CharacterCodes2["O"] = 79] = "O";
  CharacterCodes2[CharacterCodes2["P"] = 80] = "P";
  CharacterCodes2[CharacterCodes2["Q"] = 81] = "Q";
  CharacterCodes2[CharacterCodes2["R"] = 82] = "R";
  CharacterCodes2[CharacterCodes2["S"] = 83] = "S";
  CharacterCodes2[CharacterCodes2["T"] = 84] = "T";
  CharacterCodes2[CharacterCodes2["U"] = 85] = "U";
  CharacterCodes2[CharacterCodes2["V"] = 86] = "V";
  CharacterCodes2[CharacterCodes2["W"] = 87] = "W";
  CharacterCodes2[CharacterCodes2["X"] = 88] = "X";
  CharacterCodes2[CharacterCodes2["Y"] = 89] = "Y";
  CharacterCodes2[CharacterCodes2["Z"] = 90] = "Z";
  CharacterCodes2[CharacterCodes2["asterisk"] = 42] = "asterisk";
  CharacterCodes2[CharacterCodes2["backslash"] = 92] = "backslash";
  CharacterCodes2[CharacterCodes2["closeBrace"] = 125] = "closeBrace";
  CharacterCodes2[CharacterCodes2["closeBracket"] = 93] = "closeBracket";
  CharacterCodes2[CharacterCodes2["colon"] = 58] = "colon";
  CharacterCodes2[CharacterCodes2["comma"] = 44] = "comma";
  CharacterCodes2[CharacterCodes2["dot"] = 46] = "dot";
  CharacterCodes2[CharacterCodes2["doubleQuote"] = 34] = "doubleQuote";
  CharacterCodes2[CharacterCodes2["minus"] = 45] = "minus";
  CharacterCodes2[CharacterCodes2["openBrace"] = 123] = "openBrace";
  CharacterCodes2[CharacterCodes2["openBracket"] = 91] = "openBracket";
  CharacterCodes2[CharacterCodes2["plus"] = 43] = "plus";
  CharacterCodes2[CharacterCodes2["slash"] = 47] = "slash";
  CharacterCodes2[CharacterCodes2["formFeed"] = 12] = "formFeed";
  CharacterCodes2[CharacterCodes2["tab"] = 9] = "tab";
})(CharacterCodes || (CharacterCodes = {}));

// node_modules/jsonc-parser/lib/esm/impl/string-intern.js
var cachedSpaces = new Array(20).fill(0).map((_, index) => {
  return " ".repeat(index);
});
var maxCachedValues = 200;
var cachedBreakLinesWithSpaces = {
  " ": {
    "\n": new Array(maxCachedValues).fill(0).map((_, index) => {
      return "\n" + " ".repeat(index);
    }),
    "\r": new Array(maxCachedValues).fill(0).map((_, index) => {
      return "\r" + " ".repeat(index);
    }),
    "\r\n": new Array(maxCachedValues).fill(0).map((_, index) => {
      return "\r\n" + " ".repeat(index);
    })
  },
  "	": {
    "\n": new Array(maxCachedValues).fill(0).map((_, index) => {
      return "\n" + "	".repeat(index);
    }),
    "\r": new Array(maxCachedValues).fill(0).map((_, index) => {
      return "\r" + "	".repeat(index);
    }),
    "\r\n": new Array(maxCachedValues).fill(0).map((_, index) => {
      return "\r\n" + "	".repeat(index);
    })
  }
};

// node_modules/jsonc-parser/lib/esm/impl/parser.js
var ParseOptions;
(function(ParseOptions2) {
  ParseOptions2.DEFAULT = {
    allowTrailingComma: false
  };
})(ParseOptions || (ParseOptions = {}));
function parse(text, errors = [], options = ParseOptions.DEFAULT) {
  let currentProperty = null;
  let currentParent = [];
  const previousParents = [];
  function onValue(value) {
    if (Array.isArray(currentParent)) {
      currentParent.push(value);
    } else if (currentProperty !== null) {
      currentParent[currentProperty] = value;
    }
  }
  const visitor = {
    onObjectBegin: () => {
      const object = {};
      onValue(object);
      previousParents.push(currentParent);
      currentParent = object;
      currentProperty = null;
    },
    onObjectProperty: (name) => {
      currentProperty = name;
    },
    onObjectEnd: () => {
      currentParent = previousParents.pop();
    },
    onArrayBegin: () => {
      const array = [];
      onValue(array);
      previousParents.push(currentParent);
      currentParent = array;
      currentProperty = null;
    },
    onArrayEnd: () => {
      currentParent = previousParents.pop();
    },
    onLiteralValue: onValue,
    onError: (error, offset, length) => {
      errors.push({ error, offset, length });
    }
  };
  visit(text, visitor, options);
  return currentParent[0];
}
function visit(text, visitor, options = ParseOptions.DEFAULT) {
  const _scanner = createScanner(text, false);
  const _jsonPath = [];
  let suppressedCallbacks = 0;
  function toNoArgVisit(visitFunction) {
    return visitFunction ? () => suppressedCallbacks === 0 && visitFunction(_scanner.getTokenOffset(), _scanner.getTokenLength(), _scanner.getTokenStartLine(), _scanner.getTokenStartCharacter()) : () => true;
  }
  function toOneArgVisit(visitFunction) {
    return visitFunction ? (arg) => suppressedCallbacks === 0 && visitFunction(arg, _scanner.getTokenOffset(), _scanner.getTokenLength(), _scanner.getTokenStartLine(), _scanner.getTokenStartCharacter()) : () => true;
  }
  function toOneArgVisitWithPath(visitFunction) {
    return visitFunction ? (arg) => suppressedCallbacks === 0 && visitFunction(arg, _scanner.getTokenOffset(), _scanner.getTokenLength(), _scanner.getTokenStartLine(), _scanner.getTokenStartCharacter(), () => _jsonPath.slice()) : () => true;
  }
  function toBeginVisit(visitFunction) {
    return visitFunction ? () => {
      if (suppressedCallbacks > 0) {
        suppressedCallbacks++;
      } else {
        let cbReturn = visitFunction(_scanner.getTokenOffset(), _scanner.getTokenLength(), _scanner.getTokenStartLine(), _scanner.getTokenStartCharacter(), () => _jsonPath.slice());
        if (cbReturn === false) {
          suppressedCallbacks = 1;
        }
      }
    } : () => true;
  }
  function toEndVisit(visitFunction) {
    return visitFunction ? () => {
      if (suppressedCallbacks > 0) {
        suppressedCallbacks--;
      }
      if (suppressedCallbacks === 0) {
        visitFunction(_scanner.getTokenOffset(), _scanner.getTokenLength(), _scanner.getTokenStartLine(), _scanner.getTokenStartCharacter());
      }
    } : () => true;
  }
  const onObjectBegin = toBeginVisit(visitor.onObjectBegin), onObjectProperty = toOneArgVisitWithPath(visitor.onObjectProperty), onObjectEnd = toEndVisit(visitor.onObjectEnd), onArrayBegin = toBeginVisit(visitor.onArrayBegin), onArrayEnd = toEndVisit(visitor.onArrayEnd), onLiteralValue = toOneArgVisitWithPath(visitor.onLiteralValue), onSeparator = toOneArgVisit(visitor.onSeparator), onComment = toNoArgVisit(visitor.onComment), onError = toOneArgVisit(visitor.onError);
  const disallowComments = options && options.disallowComments;
  const allowTrailingComma = options && options.allowTrailingComma;
  function scanNext() {
    while (true) {
      const token = _scanner.scan();
      switch (_scanner.getTokenError()) {
        case 4:
          handleError(
            14
            /* ParseErrorCode.InvalidUnicode */
          );
          break;
        case 5:
          handleError(
            15
            /* ParseErrorCode.InvalidEscapeCharacter */
          );
          break;
        case 3:
          handleError(
            13
            /* ParseErrorCode.UnexpectedEndOfNumber */
          );
          break;
        case 1:
          if (!disallowComments) {
            handleError(
              11
              /* ParseErrorCode.UnexpectedEndOfComment */
            );
          }
          break;
        case 2:
          handleError(
            12
            /* ParseErrorCode.UnexpectedEndOfString */
          );
          break;
        case 6:
          handleError(
            16
            /* ParseErrorCode.InvalidCharacter */
          );
          break;
      }
      switch (token) {
        case 12:
        case 13:
          if (disallowComments) {
            handleError(
              10
              /* ParseErrorCode.InvalidCommentToken */
            );
          } else {
            onComment();
          }
          break;
        case 16:
          handleError(
            1
            /* ParseErrorCode.InvalidSymbol */
          );
          break;
        case 15:
        case 14:
          break;
        default:
          return token;
      }
    }
  }
  function handleError(error, skipUntilAfter = [], skipUntil = []) {
    onError(error);
    if (skipUntilAfter.length + skipUntil.length > 0) {
      let token = _scanner.getToken();
      while (token !== 17) {
        if (skipUntilAfter.indexOf(token) !== -1) {
          scanNext();
          break;
        } else if (skipUntil.indexOf(token) !== -1) {
          break;
        }
        token = scanNext();
      }
    }
  }
  function parseString(isValue) {
    const value = _scanner.getTokenValue();
    if (isValue) {
      onLiteralValue(value);
    } else {
      onObjectProperty(value);
      _jsonPath.push(value);
    }
    scanNext();
    return true;
  }
  function parseLiteral() {
    switch (_scanner.getToken()) {
      case 11:
        const tokenValue = _scanner.getTokenValue();
        let value = Number(tokenValue);
        if (isNaN(value)) {
          handleError(
            2
            /* ParseErrorCode.InvalidNumberFormat */
          );
          value = 0;
        }
        onLiteralValue(value);
        break;
      case 7:
        onLiteralValue(null);
        break;
      case 8:
        onLiteralValue(true);
        break;
      case 9:
        onLiteralValue(false);
        break;
      default:
        return false;
    }
    scanNext();
    return true;
  }
  function parseProperty() {
    if (_scanner.getToken() !== 10) {
      handleError(3, [], [
        2,
        5
        /* SyntaxKind.CommaToken */
      ]);
      return false;
    }
    parseString(false);
    if (_scanner.getToken() === 6) {
      onSeparator(":");
      scanNext();
      if (!parseValue()) {
        handleError(4, [], [
          2,
          5
          /* SyntaxKind.CommaToken */
        ]);
      }
    } else {
      handleError(5, [], [
        2,
        5
        /* SyntaxKind.CommaToken */
      ]);
    }
    _jsonPath.pop();
    return true;
  }
  function parseObject() {
    onObjectBegin();
    scanNext();
    let needsComma = false;
    while (_scanner.getToken() !== 2 && _scanner.getToken() !== 17) {
      if (_scanner.getToken() === 5) {
        if (!needsComma) {
          handleError(4, [], []);
        }
        onSeparator(",");
        scanNext();
        if (_scanner.getToken() === 2 && allowTrailingComma) {
          break;
        }
      } else if (needsComma) {
        handleError(6, [], []);
      }
      if (!parseProperty()) {
        handleError(4, [], [
          2,
          5
          /* SyntaxKind.CommaToken */
        ]);
      }
      needsComma = true;
    }
    onObjectEnd();
    if (_scanner.getToken() !== 2) {
      handleError(7, [
        2
        /* SyntaxKind.CloseBraceToken */
      ], []);
    } else {
      scanNext();
    }
    return true;
  }
  function parseArray() {
    onArrayBegin();
    scanNext();
    let isFirstElement = true;
    let needsComma = false;
    while (_scanner.getToken() !== 4 && _scanner.getToken() !== 17) {
      if (_scanner.getToken() === 5) {
        if (!needsComma) {
          handleError(4, [], []);
        }
        onSeparator(",");
        scanNext();
        if (_scanner.getToken() === 4 && allowTrailingComma) {
          break;
        }
      } else if (needsComma) {
        handleError(6, [], []);
      }
      if (isFirstElement) {
        _jsonPath.push(0);
        isFirstElement = false;
      } else {
        _jsonPath[_jsonPath.length - 1]++;
      }
      if (!parseValue()) {
        handleError(4, [], [
          4,
          5
          /* SyntaxKind.CommaToken */
        ]);
      }
      needsComma = true;
    }
    onArrayEnd();
    if (!isFirstElement) {
      _jsonPath.pop();
    }
    if (_scanner.getToken() !== 4) {
      handleError(8, [
        4
        /* SyntaxKind.CloseBracketToken */
      ], []);
    } else {
      scanNext();
    }
    return true;
  }
  function parseValue() {
    switch (_scanner.getToken()) {
      case 3:
        return parseArray();
      case 1:
        return parseObject();
      case 10:
        return parseString(true);
      default:
        return parseLiteral();
    }
  }
  scanNext();
  if (_scanner.getToken() === 17) {
    if (options.allowEmptyContent) {
      return true;
    }
    handleError(4, [], []);
    return false;
  }
  if (!parseValue()) {
    handleError(4, [], []);
    return false;
  }
  if (_scanner.getToken() !== 17) {
    handleError(9, [], []);
  }
  return true;
}

// node_modules/jsonc-parser/lib/esm/main.js
var ScanError;
(function(ScanError2) {
  ScanError2[ScanError2["None"] = 0] = "None";
  ScanError2[ScanError2["UnexpectedEndOfComment"] = 1] = "UnexpectedEndOfComment";
  ScanError2[ScanError2["UnexpectedEndOfString"] = 2] = "UnexpectedEndOfString";
  ScanError2[ScanError2["UnexpectedEndOfNumber"] = 3] = "UnexpectedEndOfNumber";
  ScanError2[ScanError2["InvalidUnicode"] = 4] = "InvalidUnicode";
  ScanError2[ScanError2["InvalidEscapeCharacter"] = 5] = "InvalidEscapeCharacter";
  ScanError2[ScanError2["InvalidCharacter"] = 6] = "InvalidCharacter";
})(ScanError || (ScanError = {}));
var SyntaxKind;
(function(SyntaxKind2) {
  SyntaxKind2[SyntaxKind2["OpenBraceToken"] = 1] = "OpenBraceToken";
  SyntaxKind2[SyntaxKind2["CloseBraceToken"] = 2] = "CloseBraceToken";
  SyntaxKind2[SyntaxKind2["OpenBracketToken"] = 3] = "OpenBracketToken";
  SyntaxKind2[SyntaxKind2["CloseBracketToken"] = 4] = "CloseBracketToken";
  SyntaxKind2[SyntaxKind2["CommaToken"] = 5] = "CommaToken";
  SyntaxKind2[SyntaxKind2["ColonToken"] = 6] = "ColonToken";
  SyntaxKind2[SyntaxKind2["NullKeyword"] = 7] = "NullKeyword";
  SyntaxKind2[SyntaxKind2["TrueKeyword"] = 8] = "TrueKeyword";
  SyntaxKind2[SyntaxKind2["FalseKeyword"] = 9] = "FalseKeyword";
  SyntaxKind2[SyntaxKind2["StringLiteral"] = 10] = "StringLiteral";
  SyntaxKind2[SyntaxKind2["NumericLiteral"] = 11] = "NumericLiteral";
  SyntaxKind2[SyntaxKind2["LineCommentTrivia"] = 12] = "LineCommentTrivia";
  SyntaxKind2[SyntaxKind2["BlockCommentTrivia"] = 13] = "BlockCommentTrivia";
  SyntaxKind2[SyntaxKind2["LineBreakTrivia"] = 14] = "LineBreakTrivia";
  SyntaxKind2[SyntaxKind2["Trivia"] = 15] = "Trivia";
  SyntaxKind2[SyntaxKind2["Unknown"] = 16] = "Unknown";
  SyntaxKind2[SyntaxKind2["EOF"] = 17] = "EOF";
})(SyntaxKind || (SyntaxKind = {}));
var parse2 = parse;
var ParseErrorCode;
(function(ParseErrorCode2) {
  ParseErrorCode2[ParseErrorCode2["InvalidSymbol"] = 1] = "InvalidSymbol";
  ParseErrorCode2[ParseErrorCode2["InvalidNumberFormat"] = 2] = "InvalidNumberFormat";
  ParseErrorCode2[ParseErrorCode2["PropertyNameExpected"] = 3] = "PropertyNameExpected";
  ParseErrorCode2[ParseErrorCode2["ValueExpected"] = 4] = "ValueExpected";
  ParseErrorCode2[ParseErrorCode2["ColonExpected"] = 5] = "ColonExpected";
  ParseErrorCode2[ParseErrorCode2["CommaExpected"] = 6] = "CommaExpected";
  ParseErrorCode2[ParseErrorCode2["CloseBraceExpected"] = 7] = "CloseBraceExpected";
  ParseErrorCode2[ParseErrorCode2["CloseBracketExpected"] = 8] = "CloseBracketExpected";
  ParseErrorCode2[ParseErrorCode2["EndOfFileExpected"] = 9] = "EndOfFileExpected";
  ParseErrorCode2[ParseErrorCode2["InvalidCommentToken"] = 10] = "InvalidCommentToken";
  ParseErrorCode2[ParseErrorCode2["UnexpectedEndOfComment"] = 11] = "UnexpectedEndOfComment";
  ParseErrorCode2[ParseErrorCode2["UnexpectedEndOfString"] = 12] = "UnexpectedEndOfString";
  ParseErrorCode2[ParseErrorCode2["UnexpectedEndOfNumber"] = 13] = "UnexpectedEndOfNumber";
  ParseErrorCode2[ParseErrorCode2["InvalidUnicode"] = 14] = "InvalidUnicode";
  ParseErrorCode2[ParseErrorCode2["InvalidEscapeCharacter"] = 15] = "InvalidEscapeCharacter";
  ParseErrorCode2[ParseErrorCode2["InvalidCharacter"] = 16] = "InvalidCharacter";
})(ParseErrorCode || (ParseErrorCode = {}));

// src/worker/launch.mjs
async function launchSettings(root, project) {
  const file = await resolveFile(root, project, /\.csproj$/i);
  const { stdout } = await runDotnet(path9.dirname(file), ["msbuild", file, "-nologo", "-getProperty:OutputType"]);
  if (!["exe", "winexe"].includes(stdout.trim().toLowerCase())) throw Error("Select an executable C# project.");
  const relative = path9.join(path9.dirname(project), "Properties", "launchSettings.json");
  let text;
  try {
    text = await readFile3(await resolveFile(root, relative, /\.json$/i), "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }
  const errors = [];
  const settings = parse2(text.replace(/^\uFEFF/, ""), errors, { allowTrailingComma: true });
  if (errors.length || !settings) throw Error("Check the JSON in " + relative + ".");
  return Object.fromEntries(Object.entries(settings.profiles || {}).filter(([, value]) => value?.commandName === "Project"));
}

// src/worker/debugging.mjs
function managedDebugging({ register, workspace, tabs, binding, indexFor, openFile, post, startups, toolDir: toolDir2, createAdapter = debugAdapter }) {
  const sessions = /* @__PURE__ */ new Map(), breakpoints = /* @__PURE__ */ new Map();
  function marks(ws) {
    if (!breakpoints.has(ws.id)) breakpoints.set(ws.id, /* @__PURE__ */ new Map());
    return breakpoints.get(ws.id);
  }
  function state(ws, file) {
    const s = sessions.get(ws.id);
    return {
      phase: s?.phase || "idle",
      message: s?.message || "",
      frames: s?.frames || [],
      frame: s?.frame,
      variables: s?.variables || [],
      output: s?.output || "",
      hotReload: !!s?.hotReload && !s.restartRequired,
      applying: !!s?.applying,
      breaks: [...marks(ws).get(file)?.values() || []]
    };
  }
  function publish(ws) {
    for (const tab of tabs.values()) if (tab.ws.id === ws.id) post(tab, "debugState", state(ws, tab.file));
  }
  async function setBreaks(s, file) {
    const lines = [...marks(s.ws).get(file)?.values() || []];
    const { breakpoints: results } = await s.adapter.request("setBreakpoints", {
      source: { path: file },
      breakpoints: lines.map(({ line }) => ({ line }))
    });
    for (const [i, mark] of lines.entries()) Object.assign(mark, {
      id: results[i]?.id,
      verified: !!results[i]?.verified,
      message: results[i]?.message || "Waiting for matching debug symbols."
    });
    publish(s.ws);
  }
  async function selectFrame(s, id) {
    const frame = s.frames.find((f) => f.id === id);
    if (!frame) throw Error("This stack frame is no longer available.");
    const token = s.selection = /* @__PURE__ */ Symbol();
    const { scopes } = await s.adapter.request("scopes", { frameId: id });
    const variables = [];
    for (const scope of scopes.filter((sc) => !sc.expensive)) {
      const result = await s.adapter.request("variables", { variablesReference: scope.variablesReference });
      variables.push(...result.variables.map(({ name, value, type }) => ({ name, value: value.slice(0, 500), type })));
    }
    if (s.selection !== token || s.phase !== "paused") return;
    s.frame = id;
    s.variables = variables.slice(0, 100);
    publish(s.ws);
    if (frame.path) {
      const line = frame.line - 1;
      await openFile(s.ws, frame.path, { start: { line, character: frame.column - 1 }, end: { line, character: frame.column - 1 } }, { project: s.project });
    }
  }
  async function event(s, name, body) {
    if (sessions.get(s.ws.id) !== s) return;
    if (name === "output") s.output = (s.output + (body.output || "")).slice(-6e3);
    else if (name === "breakpoint") {
      const b = body.breakpoint;
      for (const rows of marks(s.ws).values()) for (const mark of rows.values()) {
        if (b.id !== void 0 && mark.id === b.id) Object.assign(mark, { verified: !!b.verified, message: b.message || "" });
      }
    } else if (name === "stopped") {
      s.phase = "paused";
      s.threadId = body.threadId;
      const { stackFrames } = await s.adapter.request("stackTrace", { threadId: body.threadId, levels: 40 });
      if (s.phase !== "paused") return;
      s.frames = stackFrames.map((f) => ({
        id: f.id,
        name: f.name,
        line: f.line,
        column: Math.max(f.column || 1, 1),
        path: f.source?.path && inside(s.ws.root, f.source.path) ? path10.relative(s.ws.root, f.source.path) : null
      }));
      if (s.frames.length) await selectFrame(s, s.frames[0].id);
    } else if (name === "continued") {
      s.phase = "running";
      s.frames = [];
      s.variables = [];
      s.selection = null;
    } else if (name === "terminated" || name === "exited") {
      s.phase = "ended";
      s.controller.abort();
      await releaseHotReload(s);
      if (body.exitCode != null) s.message = "Process exited (" + body.exitCode + ").";
    } else return;
    publish(s.ws);
  }
  function releaseHotReload(s) {
    const session = s.hotReload;
    s.hotReload = null;
    return session?.dispose().catch(() => {
    });
  }
  async function stop(s) {
    if (!s) return;
    s.controller.abort();
    const adapter = s.adapter;
    s.adapter = null;
    try {
      await adapter?.stop();
    } finally {
      await releaseHotReload(s);
      s.phase = "ended";
      publish(s.ws);
    }
  }
  async function initialize(s, dotnet) {
    const ws = s.ws;
    s.adapter = createAdapter(
      (name, body) => event(s, name, body).catch((error) => {
        s.message = error.message;
        publish(ws);
      }),
      (message) => {
        s.phase = "ended";
        releaseHotReload(s);
        s.message ||= message;
        publish(ws);
      },
      dotnet.env()
    );
    return s.adapter.request("initialize", { adapterID: "coreclr", pathFormat: "path", linesStartAt1: true, columnsStartAt1: true, supportsVariableType: true });
  }
  async function launch(ws, selection) {
    const active = sessions.get(ws.id);
    if (active && !["ended", "idle"].includes(active.phase)) throw Error("A debugging session is already running.");
    await stop(active);
    const { target: project, profile } = selection;
    if (!(await indexFor(ws).read()).projects.includes(project)) throw Error("Select a startup project in Solution Explorer.");
    const s = { ws, project, selection: null, startup: selection, phase: "building", frames: [], variables: [], output: "", controller: new AbortController() };
    sessions.set(ws.id, s);
    publish(ws);
    try {
      const file = await resolveFile(ws.root, project, /\.csproj$/i);
      const profiles = await launchSettings(ws.root, project);
      if (profile && !Object.hasOwn(profiles, profile)) throw Error("The saved launch profile changed. Select it again.");
      const settings = profiles[profile] || {};
      const cwd = path10.dirname(file);
      const dotnet = await dotnetFor(cwd), options = { cwd, signal: s.controller.signal, env: dotnet.env() };
      await run(dotnet.exe, ["build", file, "-c", "Debug", "--nologo"], options);
      const { stdout } = await run(dotnet.exe, ["msbuild", file, "-nologo", "-p:Configuration=Debug", "-getProperty:TargetPath"], options);
      const program = await resolveFile(ws.root, path10.relative(ws.root, stdout.trim()), /\.dll$/i);
      const args = (settings.commandLineArgs || "").match(/(?:[^\s"]+|"(?:\\"|[^"])*")+/g) || [];
      const env = { ...settings.applicationUrl ? { ASPNETCORE_URLS: settings.applicationUrl } : {}, ...settings.environmentVariables };
      const capabilities = await initialize(s, dotnet);
      if (capabilities.supportsOrcaHotReload && toolDir2) {
        try {
          s.hotReload = await hotReloadSession(toolDir2, file, options.signal);
          await s.hotReload.start(program);
        } catch (error) {
          await releaseHotReload(s);
          s.message = "Hot Reload unavailable. " + error.message.slice(0, 500);
        }
      }
      await s.adapter.request("launch", {
        orcaHotReload: !!s.hotReload,
        program,
        cwd: path10.resolve(cwd, settings.workingDirectory || "."),
        env,
        args: args.map((arg) => arg.replace(/^"|"$/g, "")),
        console: "internalConsole",
        stopAtEntry: false
      });
      for (const file2 of marks(ws).keys()) await setBreaks(s, file2);
      s.phase = "running";
      await s.adapter.request("configurationDone");
      publish(ws);
    } catch (error) {
      s.message = (error.stdout || error.message).slice(-3e3);
      await stop(s).catch(() => {
      });
      throw Error(s.message);
    }
  }
  register("debugStatus", (_, id) => {
    const tab = binding(id);
    return state(tab.ws, tab.file);
  });
  register("toggleBreakpoint", async ({ line }, id) => {
    const tab = binding(id);
    if (!Number.isSafeInteger(line) || line < 1) throw Error("Choose a source line.");
    const files = marks(tab.ws);
    if (!files.has(tab.file)) files.set(tab.file, /* @__PURE__ */ new Map());
    const lines = files.get(tab.file);
    if (lines.has(line)) lines.delete(line);
    else lines.set(line, { line, verified: false, message: "Breakpoint set. Start debugging to bind it." });
    const s = sessions.get(tab.ws.id);
    if (s?.adapter && ["paused", "running"].includes(s.phase)) await setBreaks(s, tab.file);
    publish(tab.ws);
    return state(tab.ws, tab.file);
  });
  register("debugCommand", async ({ command, frame }, id) => {
    const tab = binding(id), ws = tab.ws, s = sessions.get(ws.id);
    if (command === "restart") await stop(s);
    if (command === "restart" || command === "start" && (!s || s.phase === "ended"))
      return launch(ws, startups.get(ws.id) || s?.startup || { target: tab.project });
    if (command === "stop") return stop(s);
    if (command === "apply") {
      if (s?.restartRequired) throw Error(s.message);
      if (!s?.hotReload || s.phase !== "running") throw Error("Continue the startup project before applying a saved edit.");
      if (s.applying) throw Error("An update is already in progress.");
      s.applying = true;
      publish(ws);
      try {
        s.message = await s.hotReload.apply(tab.file, tab.text, s.adapter);
      } catch (error) {
        s.restartRequired = true;
        s.message = error.message + " Restart before applying more edits.";
      } finally {
        s.applying = false;
        publish(ws);
      }
      return;
    }
    if (s?.phase !== "paused") throw Error("Pause at a breakpoint before stepping.");
    if (command === "frame") return selectFrame(s, frame);
    const action = command === "start" ? "continue" : command;
    if (!["next", "stepIn", "stepOut", "continue"].includes(action)) throw Error("Unknown debugging command.");
    await s.adapter.request(action, { threadId: s.threadId });
  });
  return {
    async attachTest(ws, project, pid) {
      const current = sessions.get(ws.id);
      if (current && current.phase !== "ended") throw Error("Stop the current debugging session before debugging a test.");
      await stop(current);
      const s = { ws, project, phase: "starting", frames: [], variables: [], output: "", controller: new AbortController() };
      sessions.set(ws.id, s);
      try {
        await initialize(s, await dotnetFor(path10.dirname(path10.resolve(ws.root, project))));
        await s.adapter.request("attach", { processId: pid });
        for (const file of marks(ws).keys()) await setBreaks(s, file);
        s.phase = "running";
        await s.adapter.request("configurationDone");
        publish(ws);
        return () => stop(s).catch(() => {
        });
      } catch (error) {
        s.message = error.message;
        await stop(s).catch(() => {
        });
        throw error;
      }
    },
    sourceChanged(tab) {
      const session = sessions.get(tab.ws.id);
      if (!session || !["paused", "running"].includes(session.phase)) return;
      if (session.applying || session.restartRequired) return;
      const message = session.hotReload ? "Save the file, then choose Apply changes while running." : "Save and restart the debugger to apply your source changes.";
      if (session.message !== message) {
        session.message = message;
        publish(tab.ws);
      }
    },
    stop() {
      for (const s of sessions.values()) void stop(s).catch(() => {
      });
    }
  };
}

// src/worker/tasks.mjs
import path14 from "node:path";
import os5 from "node:os";
import { existsSync as existsSync5, mkdtempSync } from "node:fs";
import { rm as rm4, stat as stat3 } from "node:fs/promises";

// src/worker/coverage.mjs
var import_saxes = __toESM(require_saxes(), 1);
import path11 from "node:path";
import { readFile as readFile4, readdir as readdir4 } from "node:fs/promises";
async function reports(directory) {
  const files = [];
  for (const entry of await readdir4(directory, { withFileTypes: true })) {
    const file = path11.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await reports(file));
    else if (entry.isFile() && entry.name.endsWith(".cobertura.xml")) files.push(file);
  }
  return files;
}
function parse3(xml) {
  const parser = new import_saxes.SaxesParser(), sources = [], classes = [];
  let source, assembly, current;
  parser.on("opentag", ({ name, attributes }) => {
    if (name === "source") source = "";
    if (name === "package") assembly = attributes.name;
    if (name === "class") {
      current = { file: attributes.filename, assembly, lines: /* @__PURE__ */ new Map() };
      classes.push(current);
    }
    if (name === "line" && current) {
      const line = Number(attributes.number), hits = Number(attributes.hits);
      if (Number.isSafeInteger(line) && line > 0) current.lines.set(line, current.lines.get(line) || hits > 0);
    }
  });
  parser.on("text", (text) => {
    if (source !== void 0) source += text;
  });
  parser.on("closetag", ({ name }) => {
    if (name === "source") {
      sources.push(source.trim());
      source = void 0;
    }
    if (name === "class") current = null;
  });
  parser.write(xml).close();
  return { sources, classes };
}
async function readCoverage(directory, root, target, projects) {
  const xmlFiles = await reports(directory);
  if (!xmlFiles.length) throw Error("No Cobertura report. Check the test output and install coverlet.collector in the selected test project.");
  const files = /* @__PURE__ */ new Map(), paths = /* @__PURE__ */ new Map();
  for (const xml of xmlFiles) {
    const { sources, classes } = parse3(await readFile4(xml, "utf8"));
    for (const entry of classes) {
      if (!entry.file || !entry.lines.size) continue;
      const key = JSON.stringify([sources, entry.file]);
      if (!paths.has(key)) {
        let file2 = null;
        for (const base of [...sources, root, path11.dirname(path11.join(root, target))]) {
          const candidate = path11.resolve(root, base, entry.file.replaceAll("\\", "/"));
          if (inside(root, candidate)) file2 = await resolveFile(root, path11.relative(root, candidate), /\.cs$/i).catch(() => null);
          if (file2) break;
        }
        paths.set(key, file2);
      }
      const file = paths.get(key);
      if (!file) continue;
      const rel = path11.relative(root, file);
      if (!files.has(rel)) {
        const owners = projects.filter((project) => inside(path11.resolve(root, path11.dirname(project)), file)).sort((a, b) => path11.dirname(b).length - path11.dirname(a).length);
        const matching = projects.filter((project) => path11.basename(project, path11.extname(project)) === entry.assembly);
        files.set(rel, { path: rel, project: matching.length === 1 ? matching[0] : owners[0] || entry.assembly, lines: /* @__PURE__ */ new Map(), hash: fileHint(await readFile4(file, "utf8")).hash });
      }
      const lines = files.get(rel).lines;
      for (const [line, hit] of entry.lines) lines.set(line, lines.get(line) || hit);
    }
  }
  return files;
}

// src/worker/test-results.mjs
var import_saxes2 = __toESM(require_saxes(), 1);
import path12 from "node:path";
import { readdir as readdir5, readFile as readFile5 } from "node:fs/promises";
async function testResults(directory) {
  const rows = [];
  for (const name of await readdir5(directory)) {
    let append = function(text) {
      if (row && field) row.detail = (row.detail + text).slice(0, 4e3);
    };
    if (!name.endsWith(".trx")) continue;
    const parser = new import_saxes2.SaxesParser({ xmlns: true });
    let row, field;
    parser.on("opentag", (tag) => {
      if (tag.local === "UnitTestResult") {
        const outcome = tag.attributes.outcome.value;
        row = { name: tag.attributes.testName.value, outcome: outcome === "NotExecuted" ? "Skipped" : outcome, detail: "" };
      } else if (row && ["Message", "StackTrace", "StdOut", "StdErr"].includes(tag.local)) field = tag.local;
    });
    parser.on("text", append);
    parser.on("cdata", append);
    parser.on("closetag", (tag) => {
      if (tag.local === field) {
        append("\n");
        field = null;
      }
      if (tag.local === "UnitTestResult" && row) {
        rows.push(row);
        row = null;
      }
    });
    parser.write(await readFile5(path12.join(directory, name), "utf8")).close();
  }
  return rows;
}

// src/worker/tasks.mjs
import { createInterface as createInterface2 } from "node:readline";
import { spawn as spawn5 } from "node:child_process";
import { randomUUID as randomUUID2 } from "node:crypto";

// src/worker/testing-platform.mjs
var import_node2 = __toESM(require_main(), 1);
import net from "node:net";
import path13 from "node:path";
import { existsSync as existsSync4 } from "node:fs";
import { spawn as spawn4 } from "node:child_process";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";

// src/worker/process-tree.mjs
import { spawn as spawn3 } from "node:child_process";
function terminate(child) {
  if (!child?.pid) return;
  if (process.platform === "win32") {
    const killer = spawn3("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
    killer.on("error", () => child.kill());
  } else {
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {
    }
    const timer = setTimeout(() => {
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch {
      }
    }, 1500);
    child.once("close", () => {
      try {
        process.kill(-child.pid, 0);
      } catch {
        clearTimeout(timer);
      }
    });
    timer.unref();
  }
}

// src/worker/testing-platform.mjs
var outcomes = { passed: "Passed", failed: "Failed", skipped: "Skipped", "timed-out": "Timeout", error: "Error", canceled: "Aborted" };
function readableType(name) {
  let previous;
  do {
    previous = name;
    name = name.replace(/<[^<>]*>/g, "");
  } while (name !== previous);
  return name.replace(/\+/g, ".").replace(/`\d+/g, "");
}
function testingPlatformName(node) {
  const display = node["display-name"], type = node["location.type"];
  if (!type) return display;
  const readable = readableType(type);
  const prefix = [type + ".", readable + "."].find((start) => display.startsWith(start));
  return readable + "." + (prefix ? display.slice(prefix.length) : display);
}
function testingPlatformId(node, framework) {
  return framework ? framework + " " + node.uid : node.uid;
}
function testingPlatformRow(node, framework) {
  const state = node["execution-state"];
  const detail = [...new Set([
    node["error.message"],
    node["assert.expected"] && "Expected: " + node["assert.expected"],
    node["assert.actual"] && "Actual: " + node["assert.actual"],
    node["error.stacktrace"],
    node.standardOutput,
    node.standardError
  ].filter(Boolean))].join("\n").slice(0, 4e3);
  const file = node["location.file"], line = node["location.line-start"];
  return {
    id: testingPlatformId(node, framework),
    name: testingPlatformName(node),
    ...framework ? { framework } : {},
    ...outcomes[state] ? { outcome: outcomes[state] } : {},
    detail,
    ...file && Number.isSafeInteger(line) ? { location: { file, line: line - 1 } } : {}
  };
}
function selectTestingPlatformNodes(nodes, names) {
  const wanted = names.map(readableType);
  return nodes.filter((node) => {
    const type = node["location.type"] && readableType(node["location.type"]);
    const method = (node["location.method"] || "").split("(")[0];
    const qualified = type && method ? type + "." + method : testingPlatformName(node).split("(")[0].trim();
    return wanted.some((name) => qualified === name || type === name || qualified.startsWith(name + "."));
  });
}
function coverageArguments(targetPath, directory) {
  const output = path13.dirname(targetPath);
  if (existsSync4(path13.join(output, "coverlet.MTP.dll")))
    return ["--coverlet", "--coverlet-output-format", "cobertura", "--results-directory", directory];
  if (existsSync4(path13.join(output, "Microsoft.Testing.Extensions.CodeCoverage.dll")))
    return ["--coverage", "--coverage-output-format", "cobertura", "--coverage-output", "coverage.cobertura.xml", "--results-directory", directory];
  throw Error("Add Microsoft.Testing.Extensions.CodeCoverage or coverlet.MTP to the test project to collect coverage.");
}
function listen() {
  const server = net.createServer();
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}
var wait = (ms) => delay(ms, void 0, { ref: false });
async function runTestingPlatform({ dotnet, targetPath, method, tests, args = [], output, started, attached, timeout = 6e4 }) {
  const server = await listen();
  const nodes = /* @__PURE__ */ new Map(), connections = [], sockets = [];
  const runId = randomUUID();
  let child, finish, choose2;
  const finished = new Promise((resolve) => {
    finish = resolve;
  });
  const host = new Promise((resolve, reject) => {
    choose2 = { resolve, reject };
  });
  server.on("connection", async (socket) => {
    sockets.push(socket);
    const connection = (0, import_node2.createMessageConnection)(new import_node2.SocketMessageReader(socket, "utf-8"), new import_node2.SocketMessageWriter(socket, "utf-8"));
    connections.push(connection);
    connection.onNotification("testing/testUpdates/tests", ({ changes, runId: id }) => {
      if (id !== runId) return;
      if (!changes) return finish();
      for (const { node } of changes) {
        const state = node?.["execution-state"];
        if (node?.["node-type"] !== "action" || state === "in-progress" || node["retry.is-superseded"]) continue;
        nodes.set(node.uid, node);
      }
    });
    connection.onNotification("client/log", ({ message }) => output(message + "\n"));
    connection.onNotification("client/showMessage", ({ message }) => output(message + "\n"));
    connection.onNotification(() => {
    });
    connection.onRequest(() => null);
    connection.listen();
    try {
      const reply = await connection.sendRequest("initialize", {
        processId: process.pid,
        clientInfo: { name: "C# for Orca", version: "1.0.0" },
        capabilities: { testing: { debuggerProvider: false } }
      });
      if (!reply?.capabilities?.testing?.multipleConnectionProvider) choose2.resolve({ connection, pid: reply?.processId });
    } catch (error) {
      choose2.reject(error);
    }
  });
  try {
    const [command, ...prefix] = path13.extname(targetPath) === ".exe" ? [targetPath] : [dotnet.exe, "exec", targetPath];
    child = spawn4(command, [
      ...prefix,
      "--server",
      "jsonrpc",
      "--client-host",
      "127.0.0.1",
      "--client-port",
      String(server.address().port),
      "--no-banner",
      ...args
    ], {
      cwd: path13.dirname(targetPath),
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
      detached: process.platform !== "win32",
      env: dotnet.env({ DOTNET_CLI_UI_LANGUAGE: "en-US" })
    });
    started(child);
    for (const stream of [child.stdout, child.stderr]) stream.setEncoding("utf8").on("data", output);
    const exited = new Promise((resolve) => {
      child.once("error", (error) => {
        output(error.message + "\n");
        resolve();
      });
      child.once("close", resolve);
    });
    const stopped = (message) => exited.then(() => {
      throw Error(message);
    });
    const { connection, pid } = await Promise.race([
      host,
      stopped("The test application stopped before it connected."),
      wait(timeout).then(() => {
        throw Error("The test application did not connect to Test Explorer.");
      })
    ]);
    await attached?.(Number.isSafeInteger(pid) ? pid : child.pid);
    await Promise.race([
      connection.sendRequest(method, { runId, ...tests ? { tests } : {} }),
      stopped("The test application stopped during the request.")
    ]);
    await Promise.race([finished, wait(5e3)]);
    await connection.sendNotification("exit", {});
    await Promise.race([exited, wait(3e4)]);
    return [...nodes.values()];
  } finally {
    if (child && child.exitCode === null && child.signalCode === null) terminate(child);
    for (const connection of connections) connection.dispose();
    for (const socket of sockets) socket.destroy();
    server.close();
  }
}

// src/worker/tasks.mjs
var testPackages = /* @__PURE__ */ new Set([
  "microsoft.net.test.sdk",
  "mstest",
  "mstest.testadapter",
  "xunit.v3",
  "xunit.v3.mtp-v1",
  "xunit.v3.mtp-v2",
  "nunit3testadapter",
  "tunit",
  "tunit.engine",
  "microsoft.testing.platform"
]);
var enabled = (value) => value?.toLowerCase() === "true";
async function testHostChild(pid, runner) {
  const visited = /* @__PURE__ */ new Set();
  let current = pid;
  while (Number.isSafeInteger(current) && current > 1 && !visited.has(current)) {
    visited.add(current);
    const { stdout } = process.platform === "win32" ? await run("powershell.exe", [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      '(Get-CimInstance Win32_Process -Filter "ProcessId=' + current + '").ParentProcessId'
    ]) : await run("ps", ["-o", "ppid=", "-p", String(current)]);
    current = Number(stdout.trim());
    if (current === runner) return pid;
  }
  throw Error("VSTest did not report a child of the selected test run.");
}
function projectTasks({ register, workspace, explorers, indexFor, openFile, onRestoreStart, onRestore, attachTest, binding, coverageChanged = () => {
}, startups = /* @__PURE__ */ new Map() }) {
  const runs = /* @__PURE__ */ new Map();
  const discoveries = /* @__PURE__ */ new Map(), failures = /* @__PURE__ */ new Map(), coverage = /* @__PURE__ */ new Map(), platformNodes = /* @__PURE__ */ new Map(), platformTargets = /* @__PURE__ */ new Map();
  function recordResults(ws, target, key, rows) {
    const known = discoveries.get(key) || /* @__PURE__ */ new Set();
    for (const row of rows) {
      row.id ??= row.name;
      known.add(row.id);
      const failureKey = JSON.stringify([ws.id, target, row.id]);
      const source = row.detail.match(/ in ([^\n]+):line (\d+)/);
      const location = source ? { file: source[1], line: Number(source[2]) - 1 } : ["Failed", "Error", "Timeout"].includes(row.outcome) ? row.location : null;
      delete row.location;
      if (location) failures.set(failureKey, { rel: path14.relative(ws.root, location.file), line: location.line });
      else failures.delete(failureKey);
      row.located = !!location;
    }
    discoveries.set(key, known);
  }
  function capture(run2, dotnet, folder, args, append, { echo = false } = {}) {
    return new Promise((resolve, reject) => {
      let stdout = "";
      const child = run2.child = spawn5(dotnet.exe, args, {
        cwd: folder,
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
        detached: process.platform !== "win32",
        env: dotnet.env({ DOTNET_CLI_UI_LANGUAGE: "en-US", DOTNET_NOLOGO: "1" })
      });
      child.stdout.setEncoding("utf8").on("data", (chunk) => {
        stdout += chunk;
        if (echo) append(chunk);
      });
      child.stderr.setEncoding("utf8").on("data", append);
      child.once("error", reject);
      child.once("close", (status) => {
        if (status === 0) return resolve(stdout);
        if (!echo) append(stdout);
        reject(Error("dotnet " + args[0] + " failed."));
      });
    });
  }
  async function stamp(...files) {
    return (await Promise.all(files.map((file) => file ? stat3(file).then((info) => info.mtimeMs, () => 0) : 0))).join(":");
  }
  async function testingPlatformTargets(run2, dotnet, file, folder, append) {
    const cached = platformTargets.get(file);
    if (cached && cached.stamp === await stamp(file, cached.assets)) return cached.targets;
    const query = async (framework) => JSON.parse(await capture(run2, dotnet, folder, [
      "msbuild",
      file,
      "-nologo",
      "-getProperty:IsTestingPlatformApplication,IsTestProject,TargetPath,ProjectAssetsFile,TargetFrameworks",
      ...framework ? ["-property:TargetFramework=" + framework] : []
    ], append)).Properties;
    let properties = await query();
    const frameworks = [...new Set(properties.TargetFrameworks.split(";").map((name) => name.trim()).filter(Boolean))];
    const targets = [];
    for (const framework of frameworks.length ? frameworks : [void 0]) {
      if (framework) properties = await query(framework);
      if (!enabled(properties.IsTestingPlatformApplication) && !existsSync5(properties.ProjectAssetsFile)) {
        await capture(run2, dotnet, folder, ["restore", file], append, { echo: true });
        properties = await query(framework);
      }
      if (enabled(properties.IsTestingPlatformApplication)) targets.push({ framework, targetPath: properties.TargetPath });
      else if (enabled(properties.IsTestProject)) targets.push({ framework });
    }
    if (!targets.some((target) => target.targetPath)) targets.length = 0;
    platformTargets.set(file, { targets, assets: properties.ProjectAssetsFile, stamp: await stamp(file, properties.ProjectAssetsFile) });
    return targets;
  }
  async function runTestingPlatformTask({ ws, run: run2, target, file, folder, dotnet, key, test, methods: methods2, append, startCli }) {
    const { action, token } = run2;
    let directory, code = 1;
    async function runTarget({ framework, targetPath }, selected) {
      if (!targetPath) throw Error("This target framework uses VSTest. Run its tests with dotnet test.");
      const common = { dotnet, targetPath, output: append, started: (child) => {
        run2.child = child;
        if (run2.cancelled) terminate(child);
      } };
      let tests = selected && [selected];
      if (methods2) {
        tests = selectTestingPlatformNodes(await runTestingPlatform({ ...common, method: "testing/discoverTests" }), methods2);
        if (!tests.length || run2.cancelled) return [];
      }
      const args = directory ? coverageArguments(targetPath, path14.join(directory, framework || "")) : [];
      const attached = action === "debugTest" ? async (pid) => {
        if (framework) append("Debugging the " + framework + " build.\n");
        const stop = await attachTest(ws, target, pid);
        if (run2.cancelled) await stop();
        else run2.stopDebugger = stop;
      } : void 0;
      return runTestingPlatform({
        ...common,
        args,
        attached,
        tests,
        method: action === "discover" ? "testing/discoverTests" : "testing/runTests"
      });
    }
    try {
      if (!(await testingPlatformTargets(run2, dotnet, file, folder, append)).length) {
        if (run2.cancelled) return;
        startCli();
        run2.cli = true;
        return;
      }
      if (run2.cancelled) return;
      await capture(run2, dotnet, folder, ["build", file, "--nologo"], append, { echo: true });
      if (run2.cancelled) return;
      let targets = await testingPlatformTargets(run2, dotnet, file, folder, append);
      const selected = test && platformNodes.get(key)?.get(test);
      if (test) targets = targets.filter(({ framework }) => selected && framework === selected.framework);
      if (action === "coverage") directory = mkdtempSync(path14.join(os5.tmpdir(), "orca-mtp-"));
      const known = action === "discover" ? /* @__PURE__ */ new Map() : platformNodes.get(key) || /* @__PURE__ */ new Map();
      const rows = [];
      let completed = 0, failed = false;
      for (const { framework, targetPath } of targets) {
        if (run2.cancelled) break;
        try {
          const nodes = await runTarget({ framework, targetPath }, selected?.node);
          completed++;
          for (const node of nodes) {
            const identity = Object.fromEntries(Object.entries(node).filter(([name]) => ["uid", "display-name", "node-type"].includes(name) || name.startsWith("location.")));
            known.set(testingPlatformId(node, framework), { framework, node: { ...identity, "execution-state": "discovered" } });
            rows.push(testingPlatformRow(node, framework));
          }
          if (action === "debugTest" && nodes.length) break;
        } catch (error) {
          failed = true;
          if (!run2.cancelled) append("\n" + (framework ? framework + ": " : "") + error.message + "\n");
          if (action === "debugTest") break;
        }
      }
      platformNodes.set(key, known);
      if (action === "discover") {
        run2.tests = rows.map(({ id, name, framework }) => ({ id, name, ...framework ? { framework } : {} })).sort((a, b) => a.name.localeCompare(b.name));
        discoveries.set(key, new Set(run2.tests.map((row) => row.id)));
        code = failed ? 1 : 0;
        return;
      }
      run2.tests = rows;
      recordResults(ws, target, key, run2.tests);
      if ((test || methods2) && !rows.length && !failed) throw Error("No matching test ran.");
      if (action === "coverage" && completed && !run2.cancelled) {
        const files = await readCoverage(directory, ws.root, target, (await indexFor(ws).read()).projects);
        if (coverage.get(ws.id)?.token === token && !run2.cancelled) {
          coverage.set(ws.id, { token, files });
          coverageChanged(ws);
        }
      }
      code = failed || rows.some((row) => ["Failed", "Error", "Timeout", "Aborted"].includes(row.outcome)) ? 1 : 0;
    } catch (error) {
      if (!run2.cancelled) append("\n" + error.message);
    } finally {
      if (directory) await rm4(directory, { recursive: true, force: true }).catch((error) => append(error.message));
      if (run2.cli) return;
      await run2.stopDebugger?.();
      run2.state = run2.cancelled ? "cancelled" : code === 0 ? "passed" : "failed";
    }
  }
  register("launchProfiles", async ({ workspaceId, target }) => {
    const ws = await workspace();
    if (ws.id !== workspaceId || !(await indexFor(ws).read()).projects.includes(target)) throw Error("Select a workspace project.");
    return Object.keys(await launchSettings(ws.root, target));
  });
  register("workspaceTestProjects", async (_, _id, signal) => {
    const ws = await workspace();
    const { projects } = await indexFor(ws).read();
    const tests = [];
    for (let i = 0; i < projects.length; i += 4) {
      await Promise.all(projects.slice(i, i + 4).map(async (project) => {
        const file = await resolveFile(ws.root, project, /\.csproj$/i);
        const { stdout } = await runDotnet(path14.dirname(file), [
          "msbuild",
          file,
          "-nologo",
          "-getProperty:IsTestProject,IsTestingPlatformApplication,UsingMSTestSdk",
          "-getItem:PackageReference"
        ], { signal });
        const { Properties: properties, Items: items } = JSON.parse(stdout);
        if (enabled(properties.IsTestProject) || enabled(properties.IsTestingPlatformApplication) || enabled(properties.UsingMSTestSdk) || items.PackageReference.some((p) => testPackages.has(p.Identity.toLowerCase()))) tests.push(project);
      }));
    }
    return { workspaceId: ws.id, projects: tests.sort() };
  });
  register("testProjects", async () => {
    const ws = await workspace();
    const { projects } = await indexFor(ws).read();
    return { workspaceId: ws.id, projects: [...projects].sort((a, b) => Number(/test/i.test(b)) - Number(/test/i.test(a)) || a.localeCompare(b)) };
  });
  register("startTask", async ({ workspaceId, target, action, test, methods: methods2, profile }, id) => {
    const ws = await workspace();
    const snapshot = explorers.get(ws.id);
    const testing = ["discover", "test", "debugTest", "coverage"].includes(action);
    const allowed = testing || action === "run" ? (await indexFor(ws).read()).projects.includes(target) : snapshot?.projects.includes(target) || snapshot?.layouts.has(target);
    if (ws.id !== workspaceId || !allowed)
      throw Error("Select a project or solution in this workspace.");
    if (!testing && !["restore", "build", "clean", "rebuild", "watch", "run"].includes(action)) throw Error("Unknown project command.");
    const file = await resolveFile(ws.root, target, /\.(csproj|slnx?)$/i);
    const key = JSON.stringify([ws.id, target]);
    if (methods2 && (!Array.isArray(methods2) || !methods2.length || methods2.some((m) => typeof m !== "string" || !m.length)))
      throw Error("Select a test method or class.");
    if (test && !discoveries.get(key)?.has(test)) throw Error("Discover this test before running it.");
    if (action === "watch" && !target.endsWith(".csproj")) throw Error("Select a project to watch.");
    if (action === "run") {
      const profiles = await launchSettings(ws.root, target);
      if (profile && !Object.hasOwn(profiles, profile)) throw Error("Select an available launch profile.");
      startups.set(ws.id, { target, profile });
    }
    const folder = path14.dirname(file);
    const dotnet = await dotnetFor(folder);
    if (runs.get(id)?.state === "running") throw Error("A command is already running.");
    const token = randomUUID2();
    const run2 = { token, target, action, workspaceId, state: "running", output: "", errors: [], tests: [] };
    runs.set(id, run2);
    if (action === "coverage") {
      coverage.set(ws.id, { token, files: /* @__PURE__ */ new Map() });
      coverageChanged(ws);
    }
    const append = (chunk) => {
      run2.output = (run2.output + chunk).slice(-2e4);
    };
    if (testing && /\.csproj$/i.test(file))
      void runTestingPlatformTask({ ws, run: run2, target, file, folder, dotnet, key, test, methods: methods2, append, startCli });
    else startCli();
    return { token };
    function startCli() {
      if (run2.cancelled) {
        run2.state = "cancelled";
        return;
      }
      const args = action === "run" ? ["run", "--project", file, ...profile ? ["--launch-profile", profile] : ["--no-launch-profile"]] : action === "watch" ? ["watch", "--project", file, "--non-interactive", "build"] : [testing ? "test" : action === "rebuild" ? "build" : action, file, "--nologo"];
      if (action === "rebuild") args.push("-t:Rebuild");
      if (action === "discover") args.push("--list-tests");
      let directory;
      if (["test", "debugTest", "coverage"].includes(action)) {
        directory = mkdtempSync(path14.join(os5.tmpdir(), "orca-vstest-"));
        args.push("--logger", "trx", "--results-directory", directory);
        if (action === "coverage") args.push("--collect", "XPlat Code Coverage;Format=cobertura");
        if (methods2) {
          const filters = methods2.map((method) => "FullyQualifiedName=" + method.replace(/[\\()&|=!~]/g, (c) => "\\" + c));
          args.push("--filter", filters.map((f) => "(" + f + ")").join("|"));
        } else if (test) {
          const exact = test.replace(/[\\()&|=!~]/g, (c) => "\\" + c);
          args.push("--filter", "(FullyQualifiedName=" + exact + ")|(DisplayName=" + exact + ")|(Name=" + exact + ")");
        }
      }
      const child = run2.child = spawn5(dotnet.exe, args, {
        cwd: folder,
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
        detached: process.platform !== "win32",
        env: dotnet.env({ DOTNET_CLI_UI_LANGUAGE: "en-US", DOTNET_WATCH_SUPPRESS_EMOJIS: "1", ...action === "debugTest" ? { VSTEST_HOST_DEBUG: "1" } : {} })
      });
      if (action === "restore") onRestoreStart(ws);
      const seen = /* @__PURE__ */ new Set();
      let listing = false;
      function parseLine(line) {
        if (action === "debugTest" && !run2.attaching) {
          const match2 = line.match(/^Process Id:\s*(\d+),\s*Name:/i);
          if (match2) {
            run2.attaching = true;
            testHostChild(Number(match2[1]), child.pid).then((pid) => {
              if (run2.cancelled) throw Error("Test cancelled.");
              return attachTest(ws, target, pid);
            }).then((stop) => {
              if (run2.cancelled || run2.state !== "running") void stop();
              else run2.stopDebugger = stop;
            }).catch((error) => {
              append("\n" + error.message);
              terminate(child);
            });
          }
        }
        if (action === "discover") {
          if (/^The following Tests are available:/i.test(line.trim())) listing = true;
          else if (listing && /^    \S/.test(line)) seen.add(line.trim());
          else if (line.trim()) listing = false;
          return;
        }
        if (!["build", "rebuild", "watch", "clean"].includes(action)) return;
        const match = line.match(/^\s*(.+?)\((\d+),(\d+)(?:,\d+,\d+)?\)\s*:\s*(error|warning)\s+([\w-]+)\s*:\s*(.*?)(?:\s+\[[^\]]+\])?$/i);
        if (!match) return;
        const [, file2, row, column, severity, code, message] = match;
        const rel = path14.relative(ws.root, path14.resolve(folder, file2));
        if (path14.isAbsolute(rel) || rel.startsWith(".." + path14.sep) || !/\.csx?$/i.test(rel)) return;
        const label = rel + "(" + row + "," + column + ") \xB7 " + severity + " " + code + " \xB7 " + message;
        if (seen.has(label)) return;
        seen.add(label);
        run2.errors.push({ label, rel, position: { line: Number(row) - 1, character: Number(column) - 1 } });
      }
      for (const stream of [child.stdout, child.stderr]) {
        stream.setEncoding("utf8");
        stream.on("data", append);
        createInterface2({ input: stream, crlfDelay: Infinity }).on("line", parseLine);
      }
      child.on("error", (e) => append(e.message));
      child.once("close", async (code) => {
        try {
          if (directory) {
            run2.tests = await testResults(directory);
            if (action === "coverage" && !run2.cancelled) {
              const files = await readCoverage(directory, ws.root, target, (await indexFor(ws).read()).projects);
              if (coverage.get(ws.id)?.token === token && !run2.cancelled) {
                coverage.set(ws.id, { token, files });
                coverageChanged(ws);
              }
            }
            recordResults(ws, target, key, run2.tests);
            if ((test || methods2) && !run2.cancelled && !run2.tests.length) {
              append("No matching test ran.");
              code = 1;
            }
          }
          if (action === "discover" && code === 0 && !run2.cancelled) {
            discoveries.set(key, seen);
            run2.tests = [...seen].sort().map((name) => ({ id: name, name }));
          }
        } catch (e) {
          append(e.message);
          code = 1;
        } finally {
          if (directory) await rm4(directory, { recursive: true, force: true }).catch((e) => append(e.message));
        }
        await run2.stopDebugger?.();
        run2.state = run2.cancelled ? "cancelled" : code === 0 ? "passed" : "failed";
        if (action === "restore") onRestore(ws, run2.state === "passed" ? target : null);
      });
    }
  });
  register("coverageSummary", async ({ workspaceId, offset = 0 }) => {
    const ws = await workspace();
    if (ws.id !== workspaceId) throw Error("The active workspace changed.");
    const report = coverage.get(ws.id);
    const rows = [...report?.files.values() || []].slice(offset, offset + 80).map((file) => ({
      path: file.path,
      project: file.project,
      total: file.lines.size,
      covered: [...file.lines.values()].filter(Boolean).length
    }));
    return { token: report?.token ?? null, rows };
  });
  register("openCoverage", async ({ workspaceId, token, path: rel }) => {
    const ws = await workspace(), report = coverage.get(ws.id), file = report?.files.get(rel);
    if (ws.id !== workspaceId || report?.token !== token || !file) throw Error("Refresh the coverage report.");
    const line = [...file.lines.keys()].sort((a, b) => a - b)[0] - 1;
    const start = { line, character: 0 };
    await openFile(ws, rel, { start, end: start });
  });
  register("coverageInfo", (_, id) => {
    const tab = binding(id);
    return coverage.get(tab.ws.id)?.files.get(path14.relative(tab.ws.root, tab.file))?.hash || null;
  });
  register("coverageLines", ({ hash, first, last }, id) => {
    const tab = binding(id);
    const file = coverage.get(tab.ws.id)?.files.get(path14.relative(tab.ws.root, tab.file));
    if (!file || file.hash !== hash) return [];
    return [...file.lines].filter(([line]) => line >= first && line <= last);
  });
  register("testRows", async ({ token, offset = 0 }, id) => {
    const run2 = runs.get(id);
    if (run2?.token !== token || (await workspace()).id !== run2.workspaceId) throw Error("Test run changed.");
    return run2.tests.slice(offset, offset + 10);
  });
  register("openTestFailure", async ({ workspaceId, project, test }) => {
    const ws = await workspace();
    const source = failures.get(JSON.stringify([ws.id, project, test]));
    if (ws.id !== workspaceId || !source) throw Error("No current failure location for this test.");
    await resolveFile(ws.root, source.rel, /\.cs$/i);
    const start = { line: source.line, character: 0 };
    await openFile(ws, source.rel, { start, end: start }, { project });
  });
  register("taskErrors", async ({ token, offset = 0 }, id) => {
    const run2 = runs.get(id);
    if (run2?.token !== token || (await workspace()).id !== run2.workspaceId) throw Error("Build changed.");
    return run2.errors.slice(offset, offset + 40).map((e) => e.label.slice(0, 800));
  });
  register("openBuildError", async ({ token, index }, id) => {
    const run2 = runs.get(id), ws = await workspace();
    const error = run2?.errors[index];
    if (run2?.token !== token || ws.id !== run2.workspaceId || !error) throw Error("Build changed.");
    await openFile(ws, error.rel, { start: error.position, end: error.position }, { target: run2.target });
  });
  register("taskStatus", async ({ token }, id) => {
    const run2 = runs.get(id);
    if (run2?.token !== token || (await workspace()).id !== run2.workspaceId) throw Error("Command context changed.");
    const { state, action, target, output, errors } = run2;
    return { state, action, target, output, errorCount: errors.length, testCount: run2.tests.length };
  });
  register("cancelTask", ({ token }, id) => {
    const run2 = runs.get(id);
    if (run2?.token === token && run2.state === "running") {
      run2.cancelled = true;
      terminate(run2.child);
    }
  });
  return () => {
    for (const run2 of runs.values()) if (run2.state === "running") terminate(run2.child);
  };
}

// src/worker/rename.mjs
import path15 from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID as randomUUID3 } from "node:crypto";
import { access as access2, chmod, constants, readFile as readFile6, rename as rename3, stat as stat4, unlink, writeFile as writeFile4 } from "node:fs/promises";
function changedText(text, edits) {
  const starts = [0];
  for (const match of text.matchAll(/\r\n|\n|\r/g)) starts.push(match.index + match[0].length);
  function offset({ line, character }) {
    const start = starts[line];
    if (start === void 0 || character < 0 || start + character > (starts[line + 1] ?? text.length))
      throw Error("A rename range is outside the current document.");
    return start + character;
  }
  let end = text.length, suffix = "";
  for (const edit of edits.map((e) => ({ from: offset(e.range.start), to: offset(e.range.end), text: e.newText })).sort((a, b) => b.from - a.from)) {
    if (edit.to > end || edit.from > edit.to) throw Error("Overlapping rename edits.");
    suffix = edit.text + text.slice(edit.to, end) + suffix;
    end = edit.from;
  }
  return text.slice(0, end) + suffix;
}
function renameService({ register, tabs, binding, service, post }) {
  const pending2 = /* @__PURE__ */ new Map(), busy = /* @__PURE__ */ new Set();
  const liveFile = (file, ws) => [...tabs.values()].find((t) => t.ws.root === ws.root && t.file === file);
  async function editor(tab, payload) {
    const ticket = randomUUID3();
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending2.delete(ticket);
        reject(Error("Editor timed out for " + tab.file));
      }, 1e4);
      pending2.set(ticket, { id: tab.id, finish(error) {
        clearTimeout(timer);
        pending2.delete(ticket);
        if (error) reject(Error(tab.file + " \xB7 " + error));
        else resolve();
      } });
      post(tab, "renameEdit", { ...payload, ticket });
    });
  }
  register("renameAck", ({ ticket, error }, id) => {
    const entry = pending2.get(ticket);
    if (entry?.id === id) entry.finish(error);
  });
  register("renamePreview", async ({ position, newName, revision }, id, signal) => {
    const tab = binding(id);
    if (tab.revision !== revision || !/^@?[_\p{L}][\p{L}\p{M}\p{Nd}\p{Pc}\p{Cf}]*$/u.test(newName))
      throw Error("Choose a valid C# identifier in the current document.");
    const server = await service(tab);
    const revisions = new Map([...tabs.values()].filter((t) => t.ws.root === tab.ws.root).map((t) => [t.file, { id: t.id, revision: t.revision }]));
    const result = await server.request("rename", tab.uri, { position, newName }, signal);
    if (tab.revision !== revision) throw Error("The active document changed.");
    const rows = result?.documentChanges || Object.entries(result?.changes || {}).map(([uri, edits]) => ({ textDocument: { uri }, edits }));
    const files = [];
    for (const { textDocument, edits } of rows) {
      if (!textDocument?.uri?.startsWith("file:") || !edits) throw Error("Unsupported rename operation.");
      const rel = path15.relative(tab.ws.root, fileURLToPath(textDocument.uri));
      const file = await resolveFile(tab.ws.root, rel, /\.csx?$/i);
      const live = liveFile(file, tab.ws);
      const snapshot = revisions.get(file);
      if (snapshot?.id !== live?.id || snapshot?.revision !== live?.revision)
        throw Error("File changed: " + rel);
      if (live && live.group !== tab.group && live.text !== server.documents.get(textDocument.uri)?.text)
        throw Error(rel + " is open in another project context.");
      const disk = await readFile6(file, "utf8");
      const bom = disk.startsWith("\uFEFF") ? "\uFEFF" : "";
      const original = live ? live.text : disk.slice(bom.length);
      files.push({
        rel,
        file,
        live,
        revision: live?.revision,
        disk,
        edits,
        after: bom + changedText(original, edits)
      });
    }
    const token = randomUUID3();
    tab.rename = { token, files };
    return { token, files: files.map((f) => ({ path: f.rel, lines: f.edits.map((e) => e.range.start.line + 1) })) };
  });
  register("applyRename", async ({ token }, id) => {
    const tab = binding(id), plan = tab.rename;
    if (!plan || plan.token !== token || busy.has(tab.ws.root)) throw Error("Request a new rename preview.");
    tab.rename = null;
    busy.add(tab.ws.root);
    const locked = [], saved = [], staged = [];
    async function check(f) {
      if (await resolveFile(tab.ws.root, f.rel, /\.csx?$/i) !== f.file || liveFile(f.file, tab.ws) !== f.live || f.live?.revision !== f.revision || await readFile6(f.file, "utf8") !== f.disk) throw Error("File changed: " + f.rel);
      await access2(f.file, constants.W_OK);
      if (!((await stat4(f.file)).mode & 146)) throw Error("Read-only file: " + f.rel);
    }
    try {
      for (const f of plan.files) {
        await check(f);
        if (f.live) {
          locked.push(f);
          await editor(f.live, { token, phase: "prepare", revision: f.revision });
        } else {
          f.temp = f.file + "." + randomUUID3() + ".tmp";
          const mode = (await stat4(f.file)).mode;
          await writeFile4(f.temp, f.after, { flag: "wx", mode });
          staged.push(f);
          await chmod(f.temp, mode);
        }
      }
      for (const f of plan.files) await check(f);
      for (const f of plan.files) {
        if (f.live) await editor(f.live, { token, phase: "apply", edits: f.edits });
        else {
          await check(f);
          await rename3(f.temp, f.file);
        }
        saved.push(f);
      }
    } catch (error) {
      const failures = [];
      for (const f of saved.reverse()) {
        try {
          if (f.live) await editor(f.live, { token, phase: "rollback" });
          else if (await readFile6(f.file, "utf8") === f.after) await writeFile4(f.file, f.disk);
          else throw Error("File changed again");
        } catch {
          failures.push(f.rel);
        }
      }
      if (failures.length) throw Error(error.message + " \xB7 Check partial changes in " + failures.join(", "));
      throw error;
    } finally {
      for (const f of locked) post(f.live, "renameUnlock", { token });
      for (const f of staged) await unlink(f.temp).catch(() => {
      });
      busy.delete(tab.ws.root);
    }
  });
}

// src/worker/roslyn.mjs
var import_node3 = __toESM(require_main(), 1);
import path16 from "node:path";
import { spawn as spawn6 } from "node:child_process";
import { pathToFileURL } from "node:url";
var Roslyn = class {
  constructor(options) {
    this.documents = /* @__PURE__ */ new Map();
    this.ready = this.start(options).catch((error) => {
      if (!this.closed) {
        this.closed = true;
        this.child?.kill();
        this.rpc?.dispose();
        options.onExit?.(error.message);
      }
      throw error;
    });
    this.ready.catch(() => {
    });
  }
  async start({ root, target, toolDir: toolDir2, log = () => {
  }, onExit = () => {
  }, refresh = () => {
  } }) {
    const folder = path16.dirname(path16.join(root, target));
    const host = await roslynHost(folder, toolDir2);
    this.toolchain = host.toolchain;
    if (this.closed) throw Error("Roslyn stopped.");
    const uri = pathToFileURL(root).href;
    const folders = [{ uri, name: path16.basename(root) }];
    const solution = /\.slnx?$/i.test(target) ? [path16.join(root, target)] : [];
    if (!solution.length)
      folders[0] = { uri: pathToFileURL(folder).href, name: path16.basename(folder) };
    const child = spawn6(
      host.dotnet.exe,
      [...host.args, ...solution],
      {
        cwd: folder,
        stdio: "pipe",
        windowsHide: true,
        env: host.dotnet.env()
      }
    );
    this.child = child;
    this.rpc = (0, import_node3.createMessageConnection)(
      new import_node3.StreamMessageReader(child.stdout),
      new import_node3.StreamMessageWriter(child.stdin)
    );
    let error = "";
    child.stderr.on("data", (chunk) => {
      error = (error + chunk).slice(-2e3);
    });
    const ended = (reason) => {
      if (this.closed) return;
      this.closed = true;
      this.rpc.dispose();
      onExit(reason);
    };
    child.on("error", (e) => ended(e.message));
    child.on("exit", () => ended(error || "Roslyn stopped."));
    this.rpc.onError(([e]) => log(e.message));
    this.rpc.onClose(() => ended(error || "Roslyn disconnected."));
    this.rpc.onRequest("workspace/configuration", ({ items }) => items.map(() => ({})));
    this.rpc.onRequest("workspace/workspaceFolders", () => folders);
    for (const method of [
      "client/registerCapability",
      "client/unregisterCapability",
      "window/workDoneProgress/create"
    ])
      this.rpc.onRequest(method, () => null);
    let loadToken = null, restoring = false;
    this.rpc.onNotification("$/progress", ({ token, value }) => {
      if (value?.kind === "begin" && /^Loading /.test(value.title || "")) {
        loadToken = token;
        restoring = false;
      } else if (token !== loadToken) return;
      else if (value?.kind === "report" && /restoring/i.test(value.message || "")) restoring = true;
      else if (value?.kind === "end") {
        loadToken = null;
        if (restoring) this.selfRestoredAt = Date.now();
      }
    });
    this.rpc.onRequest("workspace/diagnostic/refresh", () => {
      refresh();
      return null;
    });
    this.rpc.listen();
    return this.rpc.sendRequest("initialize", {
      processId: process.pid,
      rootUri: folders[0].uri,
      workspaceFolders: folders,
      capabilities: {
        general: { positionEncodings: ["utf-16"] },
        window: { workDoneProgress: true },
        workspace: { configuration: true, workspaceFolders: true, workspaceEdit: { documentChanges: true } },
        textDocument: {
          documentSymbol: { hierarchicalDocumentSymbolSupport: true },
          completion: {
            contextSupport: true,
            completionItem: {
              snippetSupport: false,
              labelDetailsSupport: true,
              resolveSupport: { properties: ["detail", "documentation"] }
            }
          },
          hover: { contentFormat: ["plaintext"] },
          signatureHelp: { signatureInformation: { documentationFormat: ["plaintext"] } },
          diagnostic: { dynamicRegistration: false }
        }
      }
    }).then(({ capabilities }) => {
      this.tokenLegend = capabilities.semanticTokensProvider?.legend?.tokenTypes || [];
      this.resolveCompletions = capabilities.completionProvider?.resolveProvider;
      return this.rpc.sendNotification("initialized", {});
    });
  }
  async sync(uri, text) {
    await this.ready;
    const prev = this.documents.get(uri);
    if (prev?.text === text) return;
    const version = (prev?.version || 0) + 1;
    this.documents.set(uri, { version, text });
    const textDocument = { uri, version };
    if (!prev)
      await this.rpc.sendNotification("textDocument/didOpen", {
        textDocument: { ...textDocument, languageId: "csharp", text }
      });
    else
      await this.rpc.sendNotification("textDocument/didChange", { textDocument, contentChanges: [{ text }] });
  }
  async closeDocument(uri) {
    if (!this.closed && this.documents.delete(uri))
      await this.rpc.sendNotification("textDocument/didClose", { textDocument: { uri } });
  }
  async request(method, uri, params, signal) {
    return this.sendRequest("textDocument/" + method, { ...params, textDocument: { uri } }, signal);
  }
  async sendRequest(method, params, signal) {
    await this.ready;
    signal?.throwIfAborted();
    const source = new import_node3.CancellationTokenSource();
    const cancel = () => source.cancel();
    signal?.addEventListener("abort", cancel, { once: true });
    try {
      return await this.rpc.sendRequest(method, params, source.token);
    } finally {
      signal?.removeEventListener("abort", cancel);
      source.dispose();
    }
  }
  stop() {
    this.closed = true;
    this.child?.kill();
    this.rpc?.dispose();
  }
};

// src/worker/main.mjs
var navigation = /* @__PURE__ */ new Set(["definition", "implementation", "references"]);
var methods = /* @__PURE__ */ new Set([...navigation, "hover", "signatureHelp", "completion", "diagnostic", "semanticTokens/range", "inlayHint", "referenceCounts", "testDeclarations", "codeAction", "documentSymbol", "formatting"]);
var toolDir = fileURLToPath2(new URL("./server/", import.meta.url));
var warnedToolchains = /* @__PURE__ */ new Set();
var bestEffortNotice = (toolchain) => "Running the .NET " + toolchain.knownMajor + " language service on .NET " + toolchain.sdkMajor + ". Update C# for Orca for full support.";
var shutdown;
function createWorker(orca, serverDir = toolDir, startServer = (options) => new Roslyn(options)) {
  const tabs = /* @__PURE__ */ new Map(), previews = /* @__PURE__ */ new Map(), editorRoutes = /* @__PURE__ */ new Map(), servers = /* @__PURE__ */ new Map(), choices2 = /* @__PURE__ */ new Map(), jumps = /* @__PURE__ */ new Map(), explorers = /* @__PURE__ */ new Map(), layoutRequests = /* @__PURE__ */ new Map(), problemPanels = /* @__PURE__ */ new Map(), activeEditors = /* @__PURE__ */ new Map(), treeStates = /* @__PURE__ */ new Map();
  const indexes = /* @__PURE__ */ new Map(), preparing = /* @__PURE__ */ new Map(), searches = /* @__PURE__ */ new Map(), lastTargets = /* @__PURE__ */ new Map();
  function indexFor(ws) {
    if (!indexes.has(ws.root)) {
      indexes.set(ws.root, workspaceIndex(ws.root, (changes) => {
        refreshRestored(ws, changes).catch((error) => orca.log(error.message));
      }, () => dotnetChanged(ws.root)));
    }
    return indexes.get(ws.root);
  }
  let stopped = false;
  const settingsReady = (async () => {
    if (!orca.settings) return;
    configureDotnet(await orca.settings.get("dotnetPath"));
    orca.settings.onDidChange?.(({ key: name }) => {
      if (name !== "dotnetPath") return;
      orca.settings.get("dotnetPath").then((value) => {
        if (configureDotnet(value)) dotnetChanged();
      }).catch((error) => orca.log(error.message));
    });
  })().catch((error) => orca.log("Could not read C# settings: " + error.message));
  function dotnetChanged(root) {
    forgetDotnet();
    forgetHelpers();
    for (const [group, server] of servers) {
      if (root !== void 0 && server.root !== root) continue;
      server.restored = true;
      for (const tab of tabs.values()) if (tab.group === group) post(tab, "refresh", {});
    }
    for (const explorer of explorers.values())
      if (root === void 0 || explorer.ws.root === root) post(explorer, "toolchainChanged", { workspaceId: explorer.ws.id });
  }
  const key = (...parts) => JSON.stringify(parts);
  function post(tab, event, data) {
    const route = editorRoutes.get(tab.id);
    orca.panels.post(
      event,
      route ? { ...data, editorInstance: route.instance } : data,
      { panel: route?.panel ?? tab.id }
    );
  }
  async function workspace(workspaceId) {
    await settingsReady;
    const id = workspaceId ?? (await orca.host.call("workspace.readContext"))?.workspaceId;
    const { workspaces } = await orca.host.call("workspace.list");
    const ws = workspaces.find((w) => w.id === id);
    if (!ws || ws.hostId && ws.hostId !== "local")
      throw Error("Open a local Orca workspace to connect Roslyn.");
    return { id: ws.id, name: ws.name, root: await realpath3(ws.path) };
  }
  async function loadedAfterWrites(server, files) {
    if (!server.selfRestoredAt || !files.length) return false;
    const written = await Promise.all(files.map((file) => stat5(file).then((info) => info.mtimeMs, () => Infinity)));
    return written.every((time) => time <= server.selfRestoredAt);
  }
  async function refreshRestored(ws, { assets, targets }) {
    if (stopped) return;
    for (const explorer of explorers.values())
      if (explorer.ws.root === ws.root) post(explorer, "dependenciesChanged", { workspaceId: explorer.ws.id });
    const sessions = [...servers].filter(([, server]) => server.root === ws.root);
    if (!sessions.length) return;
    const inputs = /* @__PURE__ */ new Map();
    function graph(target) {
      if (!inputs.has(target)) inputs.set(target, restoreInputs(ws.root, target, serverDir));
      return inputs.get(target);
    }
    const changed = new Set(assets);
    let unknownTarget = false;
    if (!changed.size) {
      for (const target of targets) {
        try {
          for (const asset of await graph(target)) changed.add(asset);
        } catch (error) {
          unknownTarget = true;
          orca.log(error.message);
        }
      }
    }
    await Promise.all(sessions.map(async ([group, server]) => {
      let affected = unknownTarget || targets.includes(server.target);
      if (!affected) {
        try {
          server.restoreInputs ??= graph(server.target);
          affected = (await server.restoreInputs).some((file) => changed.has(file));
        } catch (error) {
          orca.log(error.message);
          affected = true;
        }
      }
      if (!affected || stopped || servers.get(group) !== server || server.restored) return;
      if (!targets.includes(server.target) && await loadedAfterWrites(server, assets)) return;
      server.restored = true;
      for (const tab of tabs.values()) if (tab.group === group) post(tab, "refresh", {});
    }));
  }
  function takeJump(tab) {
    const id = key(tab.ws.id, tab.file), jump = jumps.get(id);
    jumps.delete(id);
    return jump?.expires > Date.now() ? jump.range : null;
  }
  async function service(tab) {
    const { group } = tab;
    const { membership } = indexFor(tab.ws);
    let server = servers.get(group);
    if (server && (server.membership !== membership || server.restored)) {
      servers.delete(group);
      clearTimeout(server.idleTimer);
      server.stop();
      server = null;
    }
    if (!server) {
      server = startServer({
        root: tab.ws.root,
        target: tab.target,
        toolDir: serverDir,
        log: (message) => orca.log(message),
        refresh: () => {
          for (const t of tabs.values()) if (t.group === group) post(t, "refresh", {});
        },
        onExit: (reason) => {
          if (servers.get(group) !== server) return;
          servers.delete(group);
          for (const t of tabs.values())
            if (t.group === group) post(t, "disconnected", { reason: reason.slice(-500) });
        }
      });
      server.membership = membership;
      server.target = tab.target;
      server.root = tab.ws.root;
      servers.set(group, server);
      server.replay = Promise.all(
        [...tabs.values()].filter((t) => t.group === group && t.text !== void 0).map((t) => server.sync(t.uri, t.text))
      );
    }
    clearTimeout(server.idleTimer);
    await Promise.all([server.ready, server.replay]);
    return server;
  }
  function retireWhenIdle(group, server) {
    const idle = () => servers.get(group) === server && ![...searches.values()].some((session) => session.page?.server === server) && ![...tabs.values(), ...previews.values()].some((tab) => tab.group === group);
    if (!server || !idle()) return;
    clearTimeout(server.idleTimer);
    server.idleTimer = setTimeout(() => {
      if (!idle()) return;
      servers.delete(group);
      server.stop();
    }, 3e4);
    server.idleTimer.unref();
  }
  function problemsChanged(ws) {
    for (const [id, workspaceId] of problemPanels)
      if (workspaceId === ws.id) post({ id }, "problemsChanged", {});
  }
  function activeFile(ws) {
    const tab = tabs.get(activeEditors.get(ws.id));
    return tab ? { project: tab.project, target: tab.target, path: path17.relative(ws.root, tab.file) } : null;
  }
  function notifyExplorer(ws) {
    const explorer = explorers.get(ws.id);
    if (explorer) post(explorer, "activeFile", { workspaceId: ws.id, file: activeFile(ws) });
  }
  function releasePreview(id) {
    const preview = previews.get(id);
    if (!preview) return;
    clearTimeout(preview.expiry);
    previews.delete(id);
    retireWhenIdle(preview.group, servers.get(preview.group));
  }
  async function release(id, clearChoice = true) {
    if (clearChoice) choices2.delete(id);
    preparing.get(id)?.abort();
    releasePreview(id);
    const tab = tabs.get(id);
    if (!tab) return;
    clearTimeout(tab.expiry);
    tabs.delete(id);
    if (tab.problems?.length) problemsChanged(tab.ws);
    if (activeEditors.get(tab.ws.id) === id) {
      activeEditors.delete(tab.ws.id);
      notifyExplorer(tab.ws);
    }
    const server = servers.get(tab.group);
    await server?.closeDocument(tab.uri);
    retireWhenIdle(tab.group, server);
  }
  function location(ws, item) {
    const uri = item?.uri || item?.targetUri;
    const range = item?.targetSelectionRange || item?.range;
    if (!uri?.startsWith("file:") || !range) return null;
    const file = fileURLToPath2(uri);
    if (!inside(ws.root, file) || !/\.csx?$/i.test(file)) return null;
    return { path: path17.relative(ws.root, file), range, ...item.label ? { label: item.label } : {} };
  }
  async function workspaceLocations(ws, result, signal) {
    const rows = [result || []].flat().map((item) => location(ws, item)).filter(Boolean);
    const paths = [...new Set(rows.map((row) => row.path))];
    const safe = /* @__PURE__ */ new Map();
    for (let i = 0; i < paths.length; i += 32) {
      signal?.throwIfAborted();
      await Promise.all(
        paths.slice(i, i + 32).map(async (rel) => {
          const file = await resolveFile(ws.root, rel, /\.csx?$/i).catch(() => null);
          if (file) safe.set(rel, path17.relative(ws.root, file));
        })
      );
    }
    return rows.filter((row) => safe.has(row.path)).map((row) => ({ ...row, path: safe.get(row.path) }));
  }
  const register = (name, fn) => orca.panels.handle(name, async (input, { panel, signal }) => {
    try {
      const perDocument = panel.surface === "editor" && panel.documentId;
      const id = perDocument ? key(panel.id, panel.documentId) : panel.id;
      if (perDocument && input?.editorInstance)
        editorRoutes.set(id, { panel: panel.id, instance: input.editorInstance });
      const value = await fn(input || {}, id, signal, panel);
      if (name === "close") editorRoutes.delete(id);
      return { value: value ?? null };
    } catch (e) {
      return { error: (e.message || String(e)).slice(0, 16384), ...e.code === "unbound" ? { code: e.code } : {} };
    }
  });
  packageManagement({ register, workspace, explorers, indexFor });
  projectAuthoring({ register, workspace, explorers, indexFor, openFile });
  const startups = /* @__PURE__ */ new Map();
  const debuggerService = managedDebugging({ register, workspace, tabs, binding, indexFor, openFile, post, startups, toolDir: serverDir });
  const stopTasks = projectTasks({
    startups,
    attachTest: debuggerService.attachTest,
    binding,
    coverageChanged(ws) {
      for (const tab of tabs.values()) if (tab.ws.id === ws.id) post(tab, "coverageChanged", {});
    },
    register,
    workspace,
    explorers,
    indexFor,
    openFile,
    onRestoreStart: (ws) => indexFor(ws).beginRestore(),
    onRestore: (ws, target) => {
      if (!stopped) indexFor(ws).endRestore(target);
    }
  });
  renameService({ register, tabs, binding, service, post });
  register("solutions", async ({ solution, workspaceId, refresh }, id) => {
    const ws = await workspace();
    if (workspaceId && ws.id !== workspaceId) throw Error("The active workspace changed.");
    const previous = explorers.get(ws.id);
    const snapshot = { ws, id, solution: solution ?? previous?.solution, contents: /* @__PURE__ */ new Map() };
    layoutRequests.set(ws.id, snapshot);
    const cache = indexFor(ws);
    if (refresh) cache.invalidate(true);
    cache.refreshIfUnwatched();
    snapshot.membership = cache.membership;
    const index = await cache.read();
    snapshot.solution = index.solutions.includes(snapshot.solution) ? snapshot.solution : index.solutions.length === 1 ? index.solutions[0] : null;
    const layouts = await solutionLayouts(ws.root, index, snapshot.solution ? [snapshot.solution] : index.solutions, serverDir);
    snapshot.layouts = new Map(layouts.map((layout) => [layout.solution, layout]));
    const members = new Set(layouts.flatMap((layout) => (layout.projects || []).map((project) => project.path)));
    snapshot.projects = snapshot.solution ? index.projects.filter((project) => members.has(project)) : index.projects;
    if (layoutRequests.get(ws.id) !== snapshot) throw Error("Solution Explorer was refreshed.");
    explorers.set(ws.id, snapshot);
    const tree = treeStates.get(key(ws.id, snapshot.solution));
    const dotnet = await dotnetFor(snapshot.solution ? targetFolder(ws.root, snapshot.solution) : ws.root);
    const toolchain = await expectedToolchain(serverDir, dotnet);
    if (toolchain.bestEffort && !warnedToolchains.has(toolchain.sdkMajor)) {
      warnedToolchains.add(toolchain.sdkMajor);
      orca.log(bestEffortNotice(toolchain));
    }
    return {
      dotnet: { path: dotnet.exe, sdkVersion: dotnet.sdkVersion },
      toolchain: {
        sdkMajor: toolchain.sdkMajor,
        knownMajor: toolchain.knownMajor,
        bestEffort: toolchain.bestEffort,
        ...toolchain.bestEffort ? { notice: bestEffortNotice(toolchain) } : {}
      },
      activeFile: activeFile(ws),
      tree: tree ? { selected: tree.selected, expanded: [...tree.expanded] } : null,
      workspaceId: ws.id,
      solutions: index.solutions,
      solution: snapshot.solution,
      projects: snapshot.projects,
      layouts,
      looseProjects: snapshot.solution ? [] : index.projects.filter((project) => !members.has(project))
    };
  });
  register("treeState", ({ workspaceId, solution, selected, expanded, collapsed, expandedKeys }) => {
    if (!explorers.has(workspaceId)) return;
    const id = key(workspaceId, solution);
    if (!treeStates.has(id)) treeStates.set(id, { selected: null, expanded: /* @__PURE__ */ new Set() });
    const state = treeStates.get(id);
    if (selected) state.selected = selected;
    if (expandedKeys) state.expanded = new Set(expandedKeys);
    if (expanded) state.expanded.add(expanded);
    if (collapsed) state.expanded.delete(collapsed);
  });
  async function explorerProject({ workspaceId, project }) {
    const ws = await workspace();
    const snapshot = explorers.get(ws.id);
    if (workspaceId !== ws.id || !snapshot?.projects?.includes(project))
      throw Error("Refresh Solution Explorer for the active workspace.");
    const cache = indexFor(ws);
    cache.refreshIfUnwatched();
    while (explorers.get(ws.id) === snapshot && !stopped) {
      const membership = cache.membership;
      let entry = snapshot.contents.get(project);
      if (entry?.membership !== membership) {
        entry = { membership, items: compileItems(ws.root, project) };
        snapshot.contents.set(project, entry);
      }
      try {
        const items = await entry.items;
        if (membership === cache.membership) return { snapshot, items, membership };
      } catch (error) {
        if (snapshot.contents.get(project) === entry) snapshot.contents.delete(project);
        throw error;
      }
    }
    throw Error("Refresh Solution Explorer for the active workspace.");
  }
  function explorerTarget(snapshot, project, solution) {
    const target = solution || snapshot.solution;
    if (target && !snapshot.layouts.get(target)?.projects?.some((entry) => entry.path === project))
      throw Error("Refresh this solution.");
    return target || project;
  }
  register("warmProject", async ({ workspaceId, project, solution }, id) => {
    const snapshot = explorers.get(workspaceId);
    if (snapshot?.id !== id || !snapshot.projects?.includes(project)) return;
    const target = explorerTarget(snapshot, project, solution);
    const group = key(workspaceId, target);
    const server = await service({ ws: snapshot.ws, group, target });
    try {
      server.warming ??= server.sendRequest("orca/warmProject", { project: path17.join(snapshot.ws.root, project) });
      await server.warming;
    } catch (error) {
      server.warming = null;
      throw error;
    } finally {
      retireWhenIdle(group, server);
    }
  });
  register("projectDependencies", async ({ workspaceId, project }) => {
    const ws = await workspace();
    if (workspaceId !== ws.id || !explorers.get(ws.id)?.projects.includes(project))
      throw Error("Refresh Solution Explorer for the active workspace.");
    return projectDependencies(ws.root, project);
  });
  register("projectFiles", async (input) => {
    const { items } = await explorerProject(input);
    const offset = input.offset || 0;
    return { items: items.slice(offset, offset + 100), total: items.length };
  });
  register("openSource", async (input) => {
    const { snapshot, items, membership } = await explorerProject(input);
    const item = items.find((row) => row.path === input.path);
    if (!item) throw Error("Refresh this project.");
    const { project } = input;
    const target = explorerTarget(snapshot, project, input.solution);
    let owner = { project, target, display: item.display };
    if (membership !== snapshot.membership || [...snapshot.layouts.values()].some((layout) => layout.error)) {
      const cache = indexFor(snapshot.ws);
      const file = path17.resolve(snapshot.ws.root, item.path);
      const cacheKey = key(file, project, target);
      owner = cache.owners.get(cacheKey) ?? await findProjectTarget(
        snapshot.ws.root,
        await cache.read(),
        item.path,
        { toolDir: serverDir, project, target }
      );
      if (!owner || (input.solution || snapshot.solution) && owner.target !== target || membership !== cache.membership) throw Error("Project membership changed. Refresh Solution Explorer.");
      cache.owners.set(cacheKey, owner);
    }
    await openFile(snapshot.ws, item.path, null, { project, target: owner.target, membership, owner });
  });
  register("openSolutionItem", async ({ workspaceId, solution, path: file }) => {
    const ws = await workspace();
    const layout = explorers.get(ws.id)?.layouts?.get(solution);
    if (ws.id !== workspaceId || !layout?.folders?.some((folder) => folder.items.includes(file)))
      throw Error("Refresh this solution.");
    if (/\.csx?$/i.test(file)) return openFile(ws, file, null, { target: solution });
    await resolveFile(ws.root, file, /./);
    await orca.host.call("editor.open", { workspaceId: ws.id, path: file });
  });
  async function ownerFor(ws, index, file, signal, preferred) {
    const jump = jumps.get(key(ws.id, file));
    const hint = jump?.expires > Date.now() ? jump : preferred;
    const cache = indexFor(ws);
    const membership = cache.membership;
    if (hint?.owner && hint.membership === membership) return hint.owner;
    const project = hint?.project;
    const target = hint?.target ?? explorers.get(ws.id)?.solution;
    const cacheKey = key(file, project, target);
    if (cache.owners.has(cacheKey)) return cache.owners.get(cacheKey);
    const owner = await findProjectTarget(
      ws.root,
      index,
      path17.relative(ws.root, file),
      { toolDir: serverDir, project, target, signal }
    );
    if (owner && membership === cache.membership) cache.owners.set(cacheKey, owner);
    return owner;
  }
  function documentIdentity(panel) {
    const identity = panel.surface === "editor" && panel.document;
    if (!identity) return null;
    if (!identity.workspaceId || !identity.path || identity.hostId && identity.hostId !== "local")
      throw Error("Open a local workspace file to connect Roslyn.");
    return identity;
  }
  register("prepare", async ({ warm = true, background = false, ...input }, id, signal, panel) => {
    if (!input.hash || !input.bytes && !documentIdentity(panel)) return;
    const previousTab = tabs.get(id);
    preparing.get(id)?.abort();
    releasePreview(id);
    const controller = new AbortController();
    preparing.set(id, controller);
    signal = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal;
    const cancelled = () => signal.aborted || stopped;
    let group, server;
    try {
      const identity = documentIdentity(panel);
      const ws = await workspace(identity?.workspaceId);
      const cache = indexFor(ws);
      cache.refreshIfUnwatched();
      const { generation, membership } = cache;
      const index = await cache.read(!identity);
      if (cancelled()) return;
      let relative = identity?.path;
      if (!identity) {
        const matches = (await candidates(ws.root, index, input)).filter((row) => row.matches);
        if (background && matches.length > 1) return { ambiguous: true };
        if (matches.length !== 1) return;
        relative = matches[0].path;
      }
      if (!/\.cs$/i.test(relative)) return;
      const file = await resolveFile(ws.root, relative, /\.cs$/i);
      const pending2 = jumps.get(key(ws.id, file));
      if (pending2?.range && pending2.expires > Date.now())
        post({ id }, "destination", { hash: input.hash, range: pending2.range });
      const preferred = explorers.get(ws.id)?.solution;
      const owner = await ownerFor(ws, index, file, signal);
      if (!owner || cancelled()) return;
      group = key(ws.id, owner.target);
      if (warm) {
        server = await service({ ws, target: owner.target, group });
        if (servers.get(group) !== server) return;
      }
      if (cancelled() || tabs.get(id) !== previousTab) return;
      const preview = { ws, group, file, owner, generation, membership, preferred, hint: input, identity };
      previews.set(id, preview);
      expireLease(id, preview);
      return true;
    } finally {
      if (preparing.get(id) === controller) preparing.delete(id);
      retireWhenIdle(group, server);
    }
  });
  register("files", async (input, id) => {
    let choice = choices2.get(id);
    if (!choice || input.reset) {
      const ws2 = await workspace();
      const cache = indexFor(ws2);
      const hint = input.reset && input.hash && !input.query ? input : null;
      choice = {
        ws: ws2,
        hint,
        generation: cache.generation,
        membership: cache.membership,
        preferred: explorers.get(ws2.id)?.solution,
        index: await cache.read(Boolean(hint))
      };
      choices2.set(id, choice);
    }
    const { ws, index } = choice;
    const suggested = [...jumps.entries()].filter(([, j]) => j.expires > Date.now() && j.workspaceId === ws.id).reverse().map(([, j]) => j.path);
    const files = await candidates(ws.root, index, input, suggested);
    if (choice.hint && input.reset && !input.query) {
      const matches = files.filter((row) => row.matches);
      if (matches.length === 1) choice.unique = matches[0].path;
    }
    return { workspace: ws.name, files, suggested };
  });
  register("openCandidate", async ({ path: rel }, id) => {
    const choice = choices2.get(id);
    if (!choice?.index.files.includes(rel)) throw Error("Refresh the workspace file list.");
    await openFile(choice.ws, rel, null);
  });
  register("targets", async ({ path: rel }, id, signal) => {
    const choice = choices2.get(id);
    if (!choice) throw Error("Refresh the workspace file list.");
    const lookup = choice.lookup = /* @__PURE__ */ Symbol();
    choice.owner = null;
    const file = await resolveFile(choice.ws.root, rel, /\.cs$/i);
    const owner = await ownerFor(choice.ws, choice.index, file, signal);
    if (signal?.aborted || choices2.get(id) !== choice || lookup !== choice.lookup)
      throw Error("Project lookup cancelled.");
    choice.file = file;
    choice.owner = owner;
    return owner ? [owner.target] : [];
  });
  register("autoBind", ({ hash }, id, signal, panel) => verifiedBind(id, previews, hash, signal, documentIdentity(panel)));
  async function verifiedBind(id, pending2, hash, signal, identity) {
    const choice = pending2.get(id);
    if (!choice?.owner || choice.hint?.hash !== hash) return null;
    if (identity?.path !== choice.identity?.path || identity?.workspaceId !== choice.identity?.workspaceId) return null;
    const ws = await workspace(identity?.workspaceId);
    if (ws.id !== choice.ws.id || ws.root !== choice.ws.root) return null;
    const cache = indexFor(ws);
    if (cache.generation !== choice.generation || explorers.get(ws.id)?.solution !== choice.preferred) {
      const generation = cache.generation;
      const index = await cache.read(!identity);
      if (identity) {
        if (await resolveFile(ws.root, identity.path, /\.cs$/i) !== choice.file) return null;
      } else {
        const matches = (await candidates(ws.root, index, choice.hint)).filter((row) => row.matches);
        if (matches.length !== 1 || path17.resolve(ws.root, matches[0].path) !== choice.file) return null;
      }
      if (cache.membership !== choice.membership || explorers.get(ws.id)?.solution !== choice.preferred) {
        choice.owner = await ownerFor(ws, index, choice.file, signal);
        if (!choice.owner) return null;
      }
      if (cache.generation !== generation) return { retry: true };
    }
    if (pending2.get(id) !== choice || signal?.aborted) return null;
    return bind(id, choice.owner.target, choice);
  }
  register("bind", async ({ target, hash }, id, signal) => {
    const choice = choices2.get(id);
    if (!hash) return bind(id, target, choice);
    if (choice?.unique && path17.resolve(choice.ws.root, choice.unique) === choice.file) {
      const result = await verifiedBind(id, choices2, hash, signal);
      if (result?.target) return result;
    }
    throw Error("The workspace changed. Try navigation again.");
  });
  async function bind(id, target, choice) {
    if (!choice?.owner || choice.owner.target !== target) throw Error("Refresh the current file connection.");
    const { ws, file } = choice;
    await release(id);
    if ([...tabs.values()].some((t) => t.ws.id === ws.id && t.file === file))
      throw Error("This file is already connected in another C# tab.");
    const membership = indexFor(ws).membership;
    const jump = jumps.get(key(ws.id, file));
    const owner = jump?.owner && jump.expires > Date.now() && jump.membership === membership ? jump.owner : choice.owner;
    const tab = {
      id,
      ws,
      file,
      project: owner.project,
      target: owner.target,
      group: key(ws.id, owner.target),
      uri: pathToFileURL2(file).href,
      revision: -1,
      membership
    };
    tabs.set(id, tab);
    lastTargets.set(ws.id, owner.target);
    return { workspaceId: ws.id, path: path17.relative(ws.root, file), ...owner, range: takeJump(tab) };
  }
  function binding(id) {
    const tab = tabs.get(id);
    if (!tab) throw Object.assign(Error("Reconnect this file to its workspace."), { code: "unbound" });
    return tab;
  }
  async function applyOwner(tab, owner, generation) {
    if (owner.target !== tab.target) {
      const previous = tab.group, server = servers.get(previous);
      await server?.closeDocument(tab.uri);
      tab.target = owner.target;
      tab.group = key(tab.ws.id, owner.target);
      retireWhenIdle(previous, server);
      if (tab.text !== void 0) await (await service(tab)).sync(tab.uri, tab.text);
    }
    tab.completions = null;
    tab.project = owner.project;
    if (activeEditors.get(tab.ws.id) === tab.id) notifyExplorer(tab.ws);
    tab.membership = generation;
    lastTargets.set(tab.ws.id, owner.target);
    post(tab, "scope", { ...owner, path: path17.relative(tab.ws.root, tab.file) });
  }
  async function checkMembership(tab) {
    const cache = indexFor(tab.ws);
    if (tab.membership === cache.membership) return;
    if (tab.checking) return tab.checking;
    const generation = cache.membership;
    tab.checking = (async () => {
      const index = await cache.read();
      const previous = index.projects.includes(tab.project) ? await ownerFor(tab.ws, index, tab.file, void 0, { project: tab.project, target: tab.target }) : null;
      const owner = previous ?? await ownerFor(tab.ws, index, tab.file);
      if (tabs.get(tab.id) !== tab) throw Error("The active file changed.");
      if (!owner) throw Error("No C# project contains " + path17.relative(tab.ws.root, tab.file));
      await applyOwner(tab, owner, generation);
    })();
    try {
      await tab.checking;
    } finally {
      tab.checking = null;
    }
  }
  register("editorActive", ({ active }, id) => {
    const tab = tabs.get(id);
    if (!tab) return;
    const wasActive = activeEditors.get(tab.ws.id) === id;
    if (Boolean(active) === wasActive) return;
    if (active) activeEditors.set(tab.ws.id, id);
    else activeEditors.delete(tab.ws.id);
    notifyExplorer(tab.ws);
  });
  register("sync", async ({ revision, text, part, last, connection }, id, signal, panel) => {
    let resumed;
    if (!tabs.has(id) && part === 0 && connection?.workspaceId) {
      const identity = documentIdentity(panel);
      if (identity && (identity.workspaceId !== connection.workspaceId || identity.path !== connection.path))
        throw Error("The active document changed. Reconnect this file.");
      const ws = await workspace(connection.workspaceId);
      const file = await resolveFile(ws.root, connection.path, /\.cs$/i);
      const index = await indexFor(ws).read();
      const options = { toolDir: serverDir, target: connection.target, signal };
      const previous = index.projects.includes(connection.project) ? await findProjectTarget(ws.root, index, connection.path, { ...options, project: connection.project }) : null;
      const owner = previous ?? await findProjectTarget(ws.root, index, connection.path, options);
      signal?.throwIfAborted();
      if (!owner) throw Error("No C# project contains " + connection.path);
      resumed = await bind(id, owner.target, { ws, file, owner });
    }
    const tab = binding(id);
    if (revision < tab.revision) return;
    if (part === 0) tab.buffer = { revision, chunks: [] };
    if (tab.buffer?.revision !== revision || part !== tab.buffer.chunks.length)
      throw Error("Retry document synchronization.");
    tab.buffer.chunks.push(text);
    if (!last) return resumed;
    const hadRevision = tab.revision >= 0;
    const previousText = tab.text;
    tab.text = tab.buffer.chunks.join("");
    tab.buffer = null;
    if (revision !== tab.revision && tab.problems?.length) {
      tab.problems = [];
      problemsChanged(tab.ws);
    }
    tab.revision = revision;
    await checkMembership(tab);
    const server = await service(tab);
    await server.sync(tab.uri, tab.text);
    if (hadRevision && previousText !== tab.text) debuggerService.sourceChanged(tab);
    if (previousText !== tab.text) for (const other of tabs.values()) {
      if (other.group !== tab.group || !other.referenceCache) continue;
      delete other.referenceCache;
      if (other !== tab) post(other, "referencesChanged", {});
    }
    return resumed;
  });
  async function referenceCounts(id, tab, server, range, signal) {
    if (tab.referenceCache?.server !== server) tab.referenceCache = { server, counts: /* @__PURE__ */ new Map() };
    const cache = tab.referenceCache;
    cache.symbols ??= await server.request("codeLens", tab.uri, {}, signal) || [];
    const { start, end } = range;
    const rows = [];
    for (const { range: range2 } of cache.symbols) {
      const pos = range2.start;
      if (pos.line < start.line || pos.line > end.line) continue;
      if (tab.referenceCache !== cache || tabs.get(id) !== tab) return null;
      signal?.throwIfAborted();
      const key2 = pos.line + ":" + pos.character;
      if (!cache.counts.has(key2)) {
        const refs = await server.request("references", tab.uri, {
          position: pos,
          context: { includeDeclaration: false }
        }, signal);
        cache.counts.set(key2, (await workspaceLocations(tab.ws, refs, signal)).length);
      }
      rows.push({ position: pos, count: cache.counts.get(key2) });
    }
    return tab.referenceCache === cache ? rows : null;
  }
  register("feature", async ({ method, params, revision }, id, signal) => {
    const tab = binding(id);
    if (!methods.has(method)) throw Error("Unknown C# editor action.");
    if (revision !== tab.revision) return null;
    await checkMembership(tab);
    const server = await service(tab);
    const memberList = method === "completion" && params.context?.triggerCharacter === ".";
    let result = method === "testDeclarations" ? await server.sendRequest("orca/testDeclarations", { textDocument: { uri: tab.uri } }, signal) : method === "referenceCounts" ? await referenceCounts(id, tab, server, params.range, signal) : memberList ? await server.sendRequest("orca/memberCompletion", { ...params, textDocument: { uri: tab.uri } }, signal) : await server.request(method, tab.uri, params, signal);
    if (revision !== tab.revision || tabs.get(id) !== tab) return null;
    if (method === "diagnostic" && Array.isArray(result?.items)) {
      if (JSON.stringify(tab.problems) !== JSON.stringify(result.items)) {
        tab.problems = result.items;
        tab.problemVersion = (tab.problemVersion || 0) + 1;
        problemsChanged(tab.ws);
      }
    }
    if (method === "codeAction") {
      result = (result || []).flatMap((action) => {
        if (!action.edit || action.disabled) return [];
        const changes = action.edit.documentChanges || Object.entries(action.edit.changes || {}).map(
          ([uri, edits]) => ({ textDocument: { uri }, edits })
        );
        if (changes.length !== 1 || changes[0].textDocument?.uri !== tab.uri || !changes[0].edits?.length) return [];
        return [{ label: action.title, edits: changes[0].edits }];
      });
    }
    if (method === "semanticTokens/range" && result)
      result = { data: result.data, legend: server.tokenLegend };
    if (navigation.has(method)) {
      result = await workspaceLocations(tab.ws, result, signal);
      if (method === "definition" && !result.length) {
        const document = await server.sendRequest("orca/externalDefinition", { textDocument: { uri: tab.uri }, position: params.position }, signal);
        if (tabs.get(id) !== tab || tab.revision !== revision) return null;
        if (document) result = [{ path: document.title, range: document.range, source: document.source }];
      }
    }
    if (method === "completion") {
      const fields = [
        "label",
        "kind",
        "detail",
        "labelDetails",
        "sortText",
        "filterText",
        "preselect",
        "insertText",
        "textEdit",
        "additionalTextEdits",
        "insertTextFormat"
      ];
      const items = Array.isArray(result) ? result : result?.items || [];
      const batch = randomUUID4();
      tab.completions = { batch, items, revision, memberList };
      const options = items.map((item, index) => {
        const row = Object.fromEntries(
          fields.filter((field) => field in item).map((field) => [field, item[field]])
        );
        if (memberList || server.resolveCompletions) row.resolve = { batch, index };
        return row;
      });
      result = { items: options, isIncomplete: Boolean(result?.isIncomplete) };
    }
    const json = JSON.stringify(result ?? null);
    if (Buffer.byteLength(json) <= 2e5) return result;
    const token = randomUUID4();
    tab.responses ??= /* @__PURE__ */ new Map();
    tab.responses.set(method, { token, json });
    return { transfer: token, length: json.length };
  });
  register("preview", async ({ path: rel, range }, id, signal) => {
    const tab = binding(id);
    const file = await resolveFile(tab.ws.root, rel, /\.csx?$/i);
    const live = servers.get(tab.group)?.documents.get(pathToFileURL2(file).href);
    const info = live || await stat5(file);
    const version = live ? "live:" + live.version : "disk:" + info.mtimeMs + ":" + info.size;
    if (tab.preview?.file !== file || tab.preview.version !== version) {
      const text = live?.text ?? await readFile7(file, { encoding: "utf8", signal });
      tab.preview = { file, version, lines: text.split(/\r?\n/) };
    }
    const firstLine = Math.max(0, range.start.line - 3);
    const offsets = [];
    const lines = tab.preview.lines.slice(firstLine, range.start.line + 4).map((text, i) => {
      const column = firstLine + i === range.start.line ? range.start.character : 0;
      const start = text.length > 4e3 ? Math.max(0, column - 200) : 0;
      offsets.push(start);
      return text.slice(start, start + 4e3);
    });
    return { firstLine, lines, offsets };
  });
  function releaseSymbolPage(page) {
    if (!page || page.server.closed) return;
    page.server.sendRequest("orca/releaseSymbolPage", { token: page.token }).catch((error) => {
      if (!page.server.closed) orca.log(error.message);
    });
    retireWhenIdle(page.group, page.server);
  }
  function resetSearch(session) {
    const page = session.page;
    session.page = null;
    session.sequence = /* @__PURE__ */ Symbol();
    releaseSymbolPage(page);
  }
  function endSearch(id) {
    const session = searches.get(id);
    if (session) resetSearch(session);
    searches.delete(id);
  }
  register("endSearch", ({ token }, id) => {
    if (searches.get(id)?.token === token) endSearch(id);
  });
  register("startSearch", async (_, id) => {
    const ws = await workspace();
    const cache = indexFor(ws);
    cache.refreshIfUnwatched();
    const index = await cache.read();
    const tab = tabs.get(id);
    if (tab?.ws.id === ws.id) await checkMembership(tab);
    const target = tab?.ws.id === ws.id && tab.target || explorers.get(ws.id)?.solution || lastTargets.get(ws.id) || index.solutions.length === 1 && index.solutions[0] || index.projects.length === 1 && index.projects[0] || null;
    const session = { ws, target, token: randomUUID4() };
    endSearch(id);
    searches.set(id, session);
    return { token: session.token, workspace: ws.name, target };
  });
  register("search", async ({ token, query, offset = 0 }, id, signal) => {
    const session = searches.get(id);
    if (session?.token !== token) throw Error("Open Quick Open again.");
    const { ws } = session;
    if (!offset) resetSearch(session);
    if (!query.startsWith("#")) return { rows: searchFiles(await indexFor(ws).read(), query) };
    const pattern = query.slice(1).trim();
    const tab = tabs.get(id);
    session.target ||= tab?.ws.id === ws.id && tab.target || explorers.get(ws.id)?.solution || lastTargets.get(ws.id);
    const target = session.target;
    if (!pattern || !target) return { rows: [], target: target || null };
    if (offset && (session.page?.pattern !== pattern || session.page.server.closed))
      throw Error("Search changed. Run the query again.");
    const sequence = session.sequence;
    const group = key(ws.id, target);
    const page = offset ? session.page : { token: randomUUID4(), pattern, group, server: await service({ ws, target, group }) };
    try {
      const result = await page.server.sendRequest("orca/workspaceSymbolPage", {
        query: pattern,
        root: ws.root,
        offset,
        token: page.token
      }, signal);
      if (!offset && result.more) {
        if (searches.get(id) === session && session.sequence === sequence && !signal?.aborted) session.page = page;
        else releaseSymbolPage(page);
      }
      const rows = [];
      for (const symbol of result.rows) {
        const loc = location(ws, symbol.location);
        if (loc) rows.push({ ...loc, name: symbol.name, kind: symbol.kind, detail: symbol.containerName || "" });
      }
      return { rows, target, more: result.more };
    } catch (error) {
      if (!offset) releaseSymbolPage(page);
      throw error;
    } finally {
      retireWhenIdle(group, page.server);
    }
  });
  register("openSearch", async ({ token, path: rel, range }, id) => {
    const session = searches.get(id);
    if (session?.token !== token) throw Error("Open Quick Open again.");
    const ws = await workspace();
    if (ws.root !== session.ws.root || ws.id !== session.ws.id) throw Error("The active workspace changed.");
    if (/\.csx?$/i.test(rel)) return openFile(ws, rel, range, { target: session.target });
    await resolveFile(ws.root, rel, /./);
    await orca.host.call("editor.open", { workspaceId: ws.id, path: rel });
  });
  register("completionInfo", async ({ batch, index }, id) => {
    const tab = binding(id);
    const list = tab.completions;
    if (!list || batch !== list.batch || !list.memberList && list.revision !== tab.revision || !list.items[index]) return null;
    const server = await service(tab);
    if (list.memberList) return server.sendRequest("orca/memberInfo", list.items[index].data);
    const item = await server.rpc.sendRequest("completionItem/resolve", list.items[index]);
    return { detail: item.detail || "", documentation: item.documentation || "" };
  });
  register("resultPart", ({ method, token, offset }, id) => {
    const tab = binding(id);
    const response = tab.responses?.get(method);
    if (!response || response.token !== token) return null;
    const part = response.json.slice(offset, offset + 24e3);
    if (offset + part.length >= response.json.length) tab.responses.delete(method);
    return part;
  });
  async function openFile(ws, rel, range, context) {
    const file = await resolveFile(ws.root, rel, /\.csx?$/i);
    for (const [k2, j] of jumps) if (j.expires <= Date.now()) jumps.delete(k2);
    const k = key(ws.id, file);
    jumps.delete(k);
    const jump = { workspaceId: ws.id, path: rel, ...context, range, expires: Date.now() + 12e4 };
    jumps.set(k, jump);
    try {
      await orca.host.call("editor.open", { workspaceId: ws.id, path: rel });
    } catch (e) {
      if (jumps.get(k) === jump) jumps.delete(k);
      throw e;
    }
    const dest = [...tabs.values()].find((t) => t.ws.id === ws.id && t.file === file);
    if (dest && jumps.get(k) === jump) {
      if (jump.owner && jump.membership === indexFor(ws).membership && (dest.project !== jump.owner.project || dest.target !== jump.owner.target)) {
        await applyOwner(dest, jump.owner, jump.membership);
        post(dest, "refresh", {});
      }
      const selection = takeJump(dest);
      if (selection) post(dest, "reveal", { range: selection });
    }
  }
  register("open", ({ path: rel, range }, id) => {
    const tab = binding(id);
    return openFile(tab.ws, rel, range, { target: tab.target });
  });
  register("restore", async (_, id) => {
    const tab = tabs.get(id) || previews.get(id);
    const ws = tab?.ws ?? await workspace();
    const dotnet = await dotnetFor(tab?.target ? targetFolder(ws.root, tab.target) : ws.root);
    const { dir } = await helperDirectory(serverDir, dotnet);
    await run(dotnet.exe, ["tool", "restore", "--tool-manifest", path17.join(dir, "dotnet-tools.json")], {
      cwd: dir,
      env: dotnet.env()
    });
    return true;
  });
  function expireLease(id, tab) {
    tab.expiry = setTimeout(() => {
      if (previews.get(id) === tab) releasePreview(id);
      else if (tabs.get(id) === tab) release(id, false).catch((e) => orca.log(e.message));
    }, 1e4);
    tab.expiry.unref();
  }
  register("lease", async (_, id, signal) => {
    const tab = previews.get(id) || binding(id);
    clearTimeout(tab.expiry);
    const token = tab.lease = /* @__PURE__ */ Symbol();
    await new Promise((resolve) => {
      const finish = () => {
        clearTimeout(timer);
        signal.removeEventListener("abort", finish);
        resolve();
      };
      const timer = setTimeout(finish, 4e4);
      signal.addEventListener("abort", finish, { once: true });
      if (signal.aborted) finish();
    });
    if ((tabs.get(id) || previews.get(id)) === tab && tab.lease === token) expireLease(id, tab);
    return true;
  });
  register("problems", async ({ offset = 0, workspaceId }, id) => {
    const ws = await workspace();
    if (workspaceId && ws.id !== workspaceId) throw Error("Workspace changed.");
    problemPanels.set(id, ws.id);
    const all = [];
    for (const tab of tabs.values()) if (tab.ws.id === ws.id) {
      tab.problems?.forEach((p, index) => all.push({
        id: tab.id,
        path: path17.relative(ws.root, tab.file),
        revision: tab.revision,
        report: tab.problemVersion,
        index,
        line: p.range.start.line,
        severity: p.severity || 3,
        message: p.message.slice(0, 1e3)
      }));
    }
    all.sort((a, b) => a.path.localeCompare(b.path) || a.severity - b.severity || a.line - b.line);
    return { workspaceId: ws.id, items: all.slice(offset, offset + 40), more: offset + 40 < all.length };
  });
  register("openProblem", async ({ workspaceId, id, revision, report, index }) => {
    const ws = await workspace(), target = tabs.get(id);
    const p = target?.problems?.[index];
    if (ws.id !== workspaceId || target?.ws.id !== ws.id || target.revision !== revision || target.problemVersion !== report || !p)
      throw Error("This diagnostic has changed.");
    return openFile(ws, path17.relative(ws.root, target.file), p.range, { target: target.target });
  });
  register("close", (_, id) => {
    problemPanels.delete(id);
    endSearch(id);
    return release(id);
  });
  return () => {
    stopped = true;
    stopTasks();
    debuggerService.stop();
    for (const task of preparing.values()) task.abort();
    for (const cache of indexes.values()) cache.close();
    for (const server of servers.values()) {
      clearTimeout(server.idleTimer);
      server.stop();
    }
    servers.clear();
    for (const tab of [...tabs.values(), ...previews.values()]) clearTimeout(tab.expiry);
    tabs.clear();
    previews.clear();
  };
}
function activate(orca) {
  shutdown = createWorker(orca);
}
function deactivate() {
  shutdown?.();
}
export {
  Roslyn,
  createWorker,
  deactivate,
  activate as default
};
/*! Bundled license information:

xmlchars/xml/1.0/ed5.js:
  (**
   * Character classes and associated utilities for the 5th edition of XML 1.0.
   *
   * @author Louis-Dominique Dubeau
   * @license MIT
   * @copyright Louis-Dominique Dubeau
   *)

xmlchars/xml/1.1/ed2.js:
  (**
   * Character classes and associated utilities for the 2nd edition of XML 1.1.
   *
   * @author Louis-Dominique Dubeau
   * @license MIT
   * @copyright Louis-Dominique Dubeau
   *)

xmlchars/xmlns/1.0/ed3.js:
  (**
   * Character class utilities for XML NS 1.0 edition 3.
   *
   * @author Louis-Dominique Dubeau
   * @license MIT
   * @copyright Louis-Dominique Dubeau
   *)

@noble/hashes/esm/utils.js:
  (*! noble-hashes - MIT License (c) 2022 Paul Miller (paulmillr.com) *)
*/
