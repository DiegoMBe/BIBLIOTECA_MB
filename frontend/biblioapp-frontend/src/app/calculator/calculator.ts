import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [FormsModule],
  selector: 'app-calculator',
  styleUrl: './calculator.css',
  templateUrl: './calculator.html',
})
export class CalculatorComponent {

  number1: number = 0;
  number2: number = 0;
  sumResult: number = 0;

  /*getNumber1(e: any){
    //console.log(e.target.value);
    this.number1 = +e.target.value;
  }

  getNumber2(e: any){
    //console.log(e.target.value);
    this.number2 = +e.target.value;
  }*/

  sum(){
    this.sumResult = this.number1+this.number2;
  }
}
