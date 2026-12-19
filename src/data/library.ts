export type Program = {
  title: string;
  code: string;
  input: string;
  expected: string;
};
export function example(
  title: string,
  body: string,
  expected: string | number,
  extra = "",
  input = "",
): Program {
  return {
    title,
    expected: String(expected),
    input,
    code:
      "#include <iostream>\n#include <string>\n" +
      (body.includes("stream") ? "#include <fstream>\n" : "") +
      (body.includes("swap") ? "#include <utility>\n" : "") +
      "using namespace std;\n\n" +
      (extra ? extra + "\n\n" : "") +
      "int main() {\n    " +
      body.replaceAll("\n", "\n    ") +
      "\n    return 0;\n}",
  };
}
const e = example;
export const demo = e(
  "Array sum",
  "int nums[] = {4, 8, 2, 6, 3};\nint sum = 0;\n\nfor (int i = 0; i < 5; i++) {\n    sum += nums[i];\n}\n\ncout << sum;",
  23,
);
export function algorithm(name: string, numbers: number[], key = 6) {
  const n = numbers.length;
  const methods: Record<string, string> = {
    "Bubble sort":
      "for(int i=0;i<n;i++)\n    for(int j=1;j<n-i;j++)\n        if(a[j-1]>a[j]) swap(a[j-1],a[j]);",
    "Selection sort":
      "for(int i=0;i<n;i++) {\n    int k=i;\n    for(int j=i+1;j<n;j++) if(a[j]<a[k]) k=j;\n    swap(a[i],a[k]);\n}",
    "Insertion sort":
      "for(int i=1;i<n;i++) {\n    int x=a[i], j=i;\n    while(j>0 && a[j-1]>x) {\n        a[j]=a[j-1];\n        j--;\n    }\n    a[j]=x;\n}",
    "Reverse array": "for(int i=0;i<n/2;i++) swap(a[i],a[n-1-i]);",
    "Array rotation":
      "int first=a[0];\nfor(int i=1;i<n;i++) a[i-1]=a[i];\na[n-1]=first;",
    "Linear search":
      "for(int i=0;i<n;i++) if(a[i]==target){\n    cout<<i;\n    return 0;\n}\ncout<<-1;",
    "Binary search":
      "int l=0,r=n-1;\nwhile(l<=r){\n    int m=(l+r)/2;\n    if(a[m]==target){cout<<m;return 0;}\n    if(a[m]<target) l=m+1;\n    else r=m-1;\n}\ncout<<-1;",
  };
  const sorted = [...numbers].sort((a, b) => a - b),
    data = name === "Binary search" ? sorted : numbers,
    search = name.includes("search");
  return e(
    name,
    "const int n = " +
      n +
      ";\nint a[n] = {" +
      data.join(", ") +
      "};\n" +
      (search ? "int target = " + key + ";\n" : "") +
      methods[name] +
      (search ? "" : '\nfor(int i=0;i<n;i++) cout<<a[i]<<" ";'),
    search
      ? data.indexOf(key)
      : (name.startsWith("Reverse")
          ? [...data].reverse()
          : name.startsWith("Array")
            ? [...data.slice(1), data[0]]
            : sorted
        ).join(" ") + " ",
  );
}
export const algorithms = [
  "Bubble sort",
  "Selection sort",
  "Insertion sort",
  "Linear search",
  "Binary search",
  "Reverse array",
  "Array rotation",
];
const arr = "int a[]={3,8,5,8,1};\n",
  mat =
    "int a[2][2]={{1,2},{3,4}};\nint b[2][2]={{2,1},{0,3}};\nint c[2][2]={};\n",
  each = "for(int i=0;i<2;i++)\n    for(int j=0;j<2;j++) ",
  print = "\n" + each + "cout<<c[i][j];";
export const examples = [
  demo,
  e("Hello World", 'cout << "Hello World";', "Hello World"),
  e(
    "Sum of two numbers",
    "int a,b;\ncin >> a >> b;\ncout << a+b;",
    11,
    "",
    "4 7",
  ),
  e("Even or odd", 'int n=17;\ncout << (n%2==0 ? "even" : "odd");', "odd"),
  e(
    "Largest of three numbers",
    "int a=5,b=7,c=6;\nint m=a>b?a:b;\ncout<<(m>c?m:c);",
    7,
  ),
  e(
    "Grade calculator",
    'int marks=84;\nif(marks>=90) cout<<"A";\nelse if(marks>=80) cout<<"B";\nelse cout<<"Keep going";',
    "B",
  ),
  e(
    "Multiplication table",
    'for(int i=1;i<=5;i++) cout<<i*3<<" ";',
    "3 6 9 12 15 ",
  ),
  e("Factorial", "int f=1;\nfor(int i=2;i<=5;i++) f*=i;\ncout<<f;", 120),
  e(
    "Fibonacci sequence",
    "int a=0,b=1;\nfor(int i=0;i<7;i++){\n    cout<<a;\n    int t=a+b;\n    a=b;\n    b=t;\n}",
    "0112358",
  ),
  e(
    "Prime number",
    "bool prime=true;\nint n=17;\nfor(int i=2;i*i<=n;i++) if(n%i==0){prime=false;break;}\ncout<<prime;",
    1,
  ),
  e(
    "Palindrome number",
    "int n=121,x=n,r=0;\nwhile(x){r=r*10+x%10;x/=10;}\ncout<<(r==n);",
    1,
  ),
  e(
    "Armstrong number",
    "int n=153,x=n,s=0;\nwhile(x){int d=x%10;s+=d*d*d;x/=10;}\ncout<<(s==n);",
    1,
  ),
  e("Reverse digits", "int n=391;\nwhile(n){cout<<n%10;n/=10;}", 193),
  e(
    "Sum of digits",
    "cout << digits(342);",
    9,
    "int digits(int n){\n    if(n==0) return 0;\n    return n%10+digits(n/10);\n}",
  ),
  e(
    "Number guessing logic",
    'int guess;\ncin>>guess;\ncout<<(guess==7?"Right":guess<7?"Low":"High");',
    "Low",
    "",
    "5",
  ),
  e(
    "Pyramid pattern",
    'for(int i=0;i<3;i++){\n    for(int j=2;j>i;j--) cout<<" ";\n    for(int j=0;j<=2*i;j++) cout<<"*";\n    cout<<endl;\n}',
    "  *\n ***\n*****\n",
  ),
  e(
    "Diamond pattern",
    'for(int i=-1;i<=1;i++){\n    int w=i<0?-i:i;\n    if(w) cout<<" ";\n    for(int j=0;j<3-2*w;j++) cout<<"*";\n    cout<<endl;\n}',
    " *\n***\n *\n",
  ),
  ...["maximum", "minimum"].map((k, i) =>
    e(
      "Array " + k,
      arr +
        "int m=a[0];\nfor(int i=1;i<5;i++) if(a[i]" +
        (i ? "<" : ">") +
        "m) m=a[i];\ncout<<m;",
      i ? 1 : 8,
    ),
  ),
  e(
    "Array average",
    arr + "double sum=0;\nfor(int i=0;i<5;i++) sum+=a[i];\ncout<<sum/5;",
    5,
  ),
  e(
    "Remove duplicates",
    arr +
      "for(int i=0;i<5;i++){\n    bool seen=false;\n    for(int j=0;j<i;j++) if(a[j]==a[i]) seen=true;\n    if(!seen) cout<<a[i];\n}",
    3851,
  ),
  e(
    "Second largest element",
    arr +
      "int m=-1,s=-1;\nfor(int i=0;i<5;i++){\n    if(a[i]>m){s=m;m=a[i];}\n    else if(a[i]<m && a[i]>s) s=a[i];\n}\ncout<<s;",
    5,
  ),
  ...algorithms.map((k) => algorithm(k, [9, 4, 6, 2, 8])),
  e("Matrix addition", mat + each + "c[i][j]=a[i][j]+b[i][j];" + print, 3337),
  e(
    "Matrix multiplication",
    mat +
      each +
      "\n        for(int k=0;k<2;k++) c[i][j]+=a[i][k]*b[k][j];" +
      print,
    "27615",
  ),
  e("Matrix transpose", mat + each + "c[i][j]=a[j][i];" + print, 1324),
  e(
    "Rotate matrix by 90 degrees",
    mat + each + "c[i][j]=a[1-j][i];" + print,
    3142,
  ),
  e(
    "Saddle point",
    mat + each + "if(a[i][j]<=a[i][1-j] && a[i][j]>=a[1-i][j]) cout<<a[i][j];",
    3,
  ),
  e(
    "String reversal",
    'string s="trace";\nfor(int i=4;i>=0;i--) cout<<s[i];',
    "ecart",
  ),
  e(
    "String palindrome",
    'string s="level",r="";\nfor(int i=4;i>=0;i--) r+=s[i];\ncout<<(s==r);',
    1,
  ),
  e(
    "Count vowels",
    'string s="code",v="aeiou";\nint count=0;\nfor(int i=0;i<4;i++)\n    for(int j=0;j<5;j++) if(s[i]==v[j]) count++;\ncout<<count;',
    2,
  ),
  e(
    "Character frequency",
    "string s=\"banana\";\nint count=0;\nfor(int i=0;i<6;i++) if(s[i]=='a') count++;\ncout<<count;",
    3,
  ),
  ...["value", "reference"].map((k, i) =>
    e(
      "Pass by " + k,
      "int x=4;\nbump(x);\ncout<<x;",
      4 + i,
      "void bump(int " + (i ? "&" : "") + "x){\n    x++;\n}",
    ),
  ),
  e(
    "Recursive factorial",
    "cout << factorial(5);",
    120,
    "int factorial(int n) {\n    if (n <= 1) return 1;\n    return n * factorial(n - 1);\n}",
  ),
  e(
    "Recursive Fibonacci",
    "cout << fib(6);",
    8,
    "int fib(int n){\n    if(n<2) return n;\n    return fib(n-1)+fib(n-2);\n}",
  ),
  e(
    "Student marks management",
    'Student s={"Mira",75};\ns.marks+=5;\ncout<<s.name<<" "<<s.marks;',
    "Mira 80",
    "struct Student { string name; int marks; };",
  ),
  e(
    "Virtual file reading and writing",
    'ofstream out("note");\nout<<"Hello";\nout.close();\nifstream in("note");\nstring word;\nin>>word;\ncout<<word;',
    "Hello",
  ),
  e(
    "Reverse a number",
    "cout<<rev(123,0);",
    321,
    "int rev(int n,int r){return n?rev(n/10,r*10+n%10):r;}",
  ),
  e(
    "Power calculation",
    "cout<<power(2,5);",
    32,
    "int power(int x,int n){return n?x*power(x,n-1):1;}",
  ),
  e(
    "Recursive binary search",
    "cout<<search(0,4,7);",
    3,
    "int a[]={1,3,5,7,9};\nint search(int l,int r,int x){\n    if(l>r) return -1;\n    int m=(l+r)/2;\n    if(a[m]==x) return m;\n    return a[m]<x?search(m+1,r,x):search(l,m-1,x);\n}",
  ),
  e(
    "Greatest common divisor",
    "cout<<gcd(48,18);",
    6,
    "int gcd(int a,int b){return b?gcd(b,a%b):a;}",
  ),
  e("Pointers", "int x=7;\nint *p=&x;\n*p+=2;\ncout<<x;", 9),
  e("Arithmetic", "cout<<7/2+2*3;", 9),
  e("Increment", "int x=5;\ncout<<x++;\ncout<<++x;", 57),
  e("Countdown", "int n=3;\ndo{cout<<n;n--;}while(n);", 321),
  e(
    "Switch",
    'int n=2;\nswitch(n){case 2: cout<<"two"; break; default: cout<<"other";}',
    "two",
  ),
  e("Substring", 'string s="trace";\ncout<<s.substr(1,3);', "rac"),
  e("Decrement", "int n=4;\ncout<<--n;\ncout<<n--;", 33),
];
